import type { Charge, Expense } from "./types";

export const formatMoney = (cents: number) =>
  (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

/** "2027-03-06" -> "06/03/2027", sem passar por fuso horário. */
export const formatDay = (iso: string) => iso.split("-").reverse().join("/");

export function addDays(iso: string, days: number): string {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Mesmo dia nos meses seguintes; em meses curtos, o último dia do mês. */
export function addMonths(iso: string, months: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + months, 0)).getUTCDate();
  return new Date(Date.UTC(year, month - 1 + months, Math.min(day, last)))
    .toISOString()
    .slice(0, 10);
}

export interface Installment {
  number: number;
  amountCents: number;
  dueDate: string;
}

/**
 * Divide o total em parcelas mensais. A soma é sempre igual ao total: os
 * centavos que sobram da divisão ficam na primeira parcela.
 */
export function buildInstallments(
  totalCents: number,
  count: number,
  firstDueDate: string,
): Installment[] {
  if (!Number.isSafeInteger(totalCents) || totalCents <= 0)
    throw new Error("Informe um valor maior que zero.");
  if (!Number.isInteger(count) || count < 1 || count > 60)
    throw new Error("Informe de 1 a 60 parcelas.");
  if (totalCents < count)
    throw new Error("O valor é baixo demais para tantas parcelas.");
  if (!isCivilDate(firstDueDate))
    throw new Error("Informe o primeiro vencimento.");
  const base = Math.floor(totalCents / count);
  return Array.from({ length: count }, (_, index) => ({
    number: index + 1,
    amountCents: index === 0 ? totalCents - base * (count - 1) : base,
    dueDate: addMonths(firstDueDate, index),
  }));
}

export function isCivilDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  return (
    Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
  );
}

export const isOverdue = (charge: Charge, today: string) =>
  charge.status === "pendente" && charge.dueDate < today;

export interface FinanceSummary {
  receivedCents: number;
  toReceiveCents: number;
  overdueCents: number;
  overdueCount: number;
  expensesCents: number;
  balanceCents: number;
}

/**
 * Números de um mês (YYYY-MM). "Recebido" conta pela data do pagamento e "a
 * receber" pelo vencimento. "Atrasado" soma todos os meses, porque uma dívida
 * antiga não pode sumir quando o mês vira.
 */
export function summarizeMonth(
  charges: Charge[],
  expenses: Expense[],
  month: string,
  today: string,
): FinanceSummary {
  const inMonth = (date: string | null) =>
    !!date && date.startsWith(`${month}-`);
  const sum = (items: { amountCents: number }[]) =>
    items.reduce((total, item) => total + item.amountCents, 0);
  const overdue = charges.filter((charge) => isOverdue(charge, today));
  const receivedCents = sum(
    charges.filter((c) => c.status === "paga" && inMonth(c.paidOn)),
  );
  const expensesCents = sum(expenses.filter((e) => inMonth(e.spentOn)));
  return {
    receivedCents,
    toReceiveCents: sum(
      charges.filter(
        (c) =>
          c.status === "pendente" && c.dueDate >= today && inMonth(c.dueDate),
      ),
    ),
    overdueCents: sum(overdue),
    overdueCount: overdue.length,
    expensesCents,
    balanceCents: receivedCents - expensesCents,
  };
}

function csvCell(value: string | number): string {
  let text = String(value);
  // Planilhas executam células que começam com estes sinais como fórmula, e
  // nomes e descrições vêm de um formulário público.
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

const csvMoney = (cents: number) => (cents / 100).toFixed(2).replace(".", ",");

/** CSV com ; e BOM: abre com acentos e colunas certas no Excel em português. */
export function financeCsv(
  charges: Charge[],
  expenses: Expense[],
  today: string,
): string {
  const rows: string[] = [
    [
      "Tipo",
      "Pessoa ou categoria",
      "Descrição",
      "Parcela",
      "Vencimento",
      "Situação",
      "Pago em",
      "Forma",
      "Valor (R$)",
    ]
      .map(csvCell)
      .join(";"),
  ];
  for (const charge of charges) {
    if (charge.status === "cancelada") continue;
    const status =
      charge.status === "paga"
        ? "Paga"
        : isOverdue(charge, today)
          ? "Atrasada"
          : "A receber";
    rows.push(
      [
        csvCell("Receita"),
        csvCell(charge.payerName),
        csvCell(charge.description),
        csvCell(`${charge.installmentNumber} de ${charge.installmentCount}`),
        csvCell(formatDay(charge.dueDate)),
        csvCell(status),
        csvCell(charge.paidOn ? formatDay(charge.paidOn) : ""),
        csvCell(charge.paymentMethod ?? ""),
        csvMoney(charge.amountCents),
      ].join(";"),
    );
  }
  for (const expense of expenses)
    rows.push(
      [
        csvCell("Despesa"),
        csvCell(expense.category),
        csvCell(expense.description),
        csvCell(""),
        csvCell(""),
        csvCell("Paga"),
        csvCell(formatDay(expense.spentOn)),
        csvCell(""),
        `-${csvMoney(expense.amountCents)}`,
      ].join(";"),
    );
  return `\uFEFF${rows.join("\r\n")}\r\n`;
}

/**
 * Lê um valor digitado em reais. Aceita "1500", "1500,50", "1.500" e
 * "R$ 1.500,00"; o ponto só é decimal quando não pode ser separador de milhar.
 */
export function parseMoney(input: string): number | null {
  let text = input.replace(/R\$|\s/g, "");
  if (!text) return null;
  if (text.includes(",") || /^\d{1,3}(\.\d{3})+$/.test(text)) {
    if (!/^(\d+|\d{1,3}(\.\d{3})+)(,\d{1,2})?$/.test(text)) return null;
    text = text.replaceAll(".", "").replace(",", ".");
  }
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return null;
  const cents = Math.round(Number(text) * 100);
  return Number.isSafeInteger(cents) ? cents : null;
}

export const moneyInput = (cents: number) =>
  (cents / 100).toFixed(2).replace(".", ",");
