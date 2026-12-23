import {
  buildInstallments,
  formatDay,
  formatMoney,
  parseMoney,
} from "../domain/finance";

/** Interpreta os campos de pagamento e descreve, em palavras, o que será criado. */
export function describePlan(
  value: string,
  count: string,
  firstDueDate: string,
) {
  const totalCents = parseMoney(value);
  if (!totalCents)
    return { plan: null, text: "Informe o valor, por exemplo 1.500,00." };
  try {
    const parts = buildInstallments(totalCents, Number(count), firstDueDate);
    const [first, second] = parts;
    const last = parts[parts.length - 1];
    const text = !second
      ? `Uma cobrança de ${formatMoney(totalCents)}, com vencimento em ${formatDay(first.dueDate)}.`
      : first.amountCents === second.amountCents
        ? `${parts.length} parcelas de ${formatMoney(first.amountCents)}, de ${formatDay(first.dueDate)} a ${formatDay(last.dueDate)}.`
        : `${parts.length} parcelas: a primeira de ${formatMoney(first.amountCents)} e as demais de ${formatMoney(second.amountCents)}, de ${formatDay(first.dueDate)} a ${formatDay(last.dueDate)}.`;
    return {
      plan: { totalCents, installments: parts.length, firstDueDate },
      text,
    };
  } catch (error) {
    return {
      plan: null,
      text: error instanceof Error ? error.message : "Confira as parcelas.",
    };
  }
}
