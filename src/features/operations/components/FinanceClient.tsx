"use client";

import { useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  MessageCircle,
  Plus,
} from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { Button } from "@/components/ui/Button";
import {
  addExpense,
  createCharge,
  deleteExpense,
  updateCharge,
} from "@/app/actions/admin/operations";
import {
  addMonths,
  financeCsv,
  formatDay,
  formatMoney,
  isOverdue,
  moneyInput,
  parseMoney,
  summarizeMonth,
} from "../domain/finance";
import { firstName } from "../domain/messages";
import {
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  type Charge,
  type Expense,
  type MessageTemplate,
} from "../domain/types";
import { describePlan } from "./payment-plan";
import {
  Dialog,
  Empty,
  Field,
  FilterTabs,
  MessageDialog,
  PaymentPreview,
  Pill,
  SelectField,
  useOperation,
} from "./shared";

type View = "mes" | "atrasadas" | "todas" | "despesas";
type Open =
  | { kind: "new-charge" | "new-expense" }
  | { kind: "pay" | "edit" | "cancel" | "undo" | "message"; charge: Charge }
  | { kind: "delete-expense"; expense: Expense };

export function FinanceClient({
  charges,
  expenses,
  templates,
  today,
}: {
  charges: Charge[];
  expenses: Expense[];
  templates: MessageTemplate[];
  today: string;
}) {
  const [month, setMonth] = useState(today.slice(0, 7));
  const [view, setView] = useState<View>("mes");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const { pending, run } = useOperation();
  const close = () => setOpen(null);

  const summary = summarizeMonth(charges, expenses, month, today);
  const monthName = new Date(`${month}-15T12:00:00Z`).toLocaleDateString(
    "pt-BR",
    { month: "long", year: "numeric", timeZone: "UTC" },
  );
  const moveMonth = (step: number) =>
    setMonth(addMonths(`${month}-01`, step).slice(0, 7));
  const term = search.trim().toLocaleLowerCase("pt-BR");
  const inView = (charge: Charge) => {
    if (view === "atrasadas") return isOverdue(charge, today);
    if (view === "todas") return true;
    return (
      charge.status !== "cancelada" &&
      (charge.dueDate.startsWith(month) ||
        Boolean(charge.paidOn?.startsWith(month)))
    );
  };
  const visible = charges.filter(
    (charge) =>
      inView(charge) &&
      (!term ||
        `${charge.payerName} ${charge.description}`
          .toLocaleLowerCase("pt-BR")
          .includes(term)),
  );
  const monthExpenses = expenses.filter((item) =>
    item.spentOn.startsWith(month),
  );

  const download = () => {
    const url = URL.createObjectURL(
      new Blob([financeCsv(charges, expenses, today)], {
        type: "text/csv;charset=utf-8",
      }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `financeiro-${today}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { label: "Recebido no mês", value: summary.receivedCents },
    { label: "A receber no mês", value: summary.toReceiveCents },
    {
      label: `Atrasado, todos os meses (${summary.overdueCount})`,
      value: summary.overdueCents,
      alert: summary.overdueCents > 0,
    },
    { label: "Despesas do mês", value: summary.expensesCents },
    {
      label: "Saldo do mês",
      value: summary.balanceCents,
      alert: summary.balanceCents < 0,
    },
  ];

  return (
    <AdminPageShell
      title="Financeiro"
      description="Controle do que entrou, do que falta receber e das despesas. Os pagamentos são feitos fora do site; aqui você registra."
      actions={
        <>
          <Button
            leftIcon={<Plus size={16} />}
            onClick={() => setOpen({ kind: "new-charge" })}
          >
            Nova cobrança
          </Button>
          <Button
            variant="outline"
            leftIcon={<Plus size={16} />}
            onClick={() => setOpen({ kind: "new-expense" })}
          >
            Nova despesa
          </Button>
          <Button
            variant="outline"
            leftIcon={<Download size={16} />}
            onClick={download}
          >
            Baixar para Excel
          </Button>
        </>
      }
    >
      <div className="flex items-center justify-between gap-2 rounded-2xl border border-stone-200 bg-white p-2 sm:justify-start">
        <button
          type="button"
          aria-label="Mês anterior"
          onClick={() => moveMonth(-1)}
          className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-stone-100"
        >
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <strong
          aria-live="polite"
          className="min-w-44 text-center text-base text-stone-800 first-letter:uppercase inline-block"
        >
          {monthName}
        </strong>
        <button
          type="button"
          aria-label="Próximo mês"
          onClick={() => moveMonth(1)}
          className="grid h-11 w-11 place-items-center rounded-lg text-primary hover:bg-stone-100"
        >
          <ChevronRight size={20} aria-hidden="true" />
        </button>
      </div>

      <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-stone-200 bg-white p-4"
          >
            <dt className="text-xs font-semibold text-stone-600">
              {card.label}
            </dt>
            <dd
              className={`mt-2 text-xl font-bold tabular-nums ${card.alert ? "text-red-800" : "text-stone-800"}`}
            >
              {formatMoney(card.value)}
            </dd>
          </div>
        ))}
      </dl>

      <FilterTabs<View>
        label="O que mostrar"
        value={view}
        onChange={setView}
        options={[
          { value: "mes", label: "Cobranças do mês" },
          {
            value: "atrasadas",
            label: "Atrasadas",
            count: summary.overdueCount,
          },
          { value: "todas", label: "Todas as cobranças" },
          { value: "despesas", label: "Despesas do mês" },
        ]}
      />

      {view === "despesas" ? (
        monthExpenses.length === 0 ? (
          <Empty>Nenhuma despesa registrada neste mês.</Empty>
        ) : (
          <ul className="space-y-3">
            {monthExpenses.map((expense) => (
              <li
                key={expense.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-4"
              >
                <div className="min-w-0">
                  <h2 className="font-bold text-stone-800 break-words">
                    {expense.description}
                  </h2>
                  <p className="text-sm text-stone-600">
                    {expense.category} · {formatDay(expense.spentOn)}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <strong className="tabular-nums text-stone-800">
                    {formatMoney(expense.amountCents)}
                  </strong>
                  <Button
                    variant="ghost"
                    onClick={() => setOpen({ kind: "delete-expense", expense })}
                  >
                    Excluir
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : (
        <>
          <Field
            label="Buscar"
            type="search"
            placeholder="Nome ou curso"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {visible.length === 0 ? (
            <Empty>
              {charges.length === 0
                ? "Nenhuma cobrança ainda. Elas são criadas quando você confirma uma inscrição, ou em “Nova cobrança”."
                : "Nenhuma cobrança para mostrar aqui."}
            </Empty>
          ) : (
            <ul className="space-y-3">
              {visible.map((charge) => {
                const late = isOverdue(charge, today);
                return (
                  <li
                    key={charge.id}
                    className="rounded-2xl border border-stone-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="font-bold text-stone-800 break-words">
                          {charge.payerName}
                        </h2>
                        <p className="text-sm text-stone-600 break-words">
                          {charge.description} · parcela{" "}
                          {charge.installmentNumber} de{" "}
                          {charge.installmentCount}
                        </p>
                      </div>
                      <div className="text-right">
                        <strong className="block text-lg tabular-nums text-stone-800">
                          {formatMoney(charge.amountCents)}
                        </strong>
                        <Pill
                          tone={
                            charge.status === "paga"
                              ? "green"
                              : charge.status === "cancelada"
                                ? "gray"
                                : late
                                  ? "red"
                                  : "amber"
                          }
                        >
                          {charge.status === "paga"
                            ? `Paga em ${formatDay(charge.paidOn!)}${charge.paymentMethod ? `, ${charge.paymentMethod}` : ""}`
                            : charge.status === "cancelada"
                              ? "Cancelada"
                              : `${late ? "Venceu" : "Vence"} em ${formatDay(charge.dueDate)}`}
                        </Pill>
                      </div>
                    </div>
                    {charge.status !== "cancelada" && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {charge.status === "paga" ? (
                          <Button
                            variant="ghost"
                            onClick={() => setOpen({ kind: "undo", charge })}
                          >
                            Desfazer pagamento
                          </Button>
                        ) : (
                          <>
                            <Button
                              onClick={() => setOpen({ kind: "pay", charge })}
                            >
                              Marcar como paga
                            </Button>
                            <Button
                              variant="outline"
                              leftIcon={<MessageCircle size={16} />}
                              onClick={() =>
                                setOpen({ kind: "message", charge })
                              }
                            >
                              WhatsApp
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() => setOpen({ kind: "edit", charge })}
                            >
                              Editar
                            </Button>
                            <Button
                              variant="ghost"
                              onClick={() =>
                                setOpen({ kind: "cancel", charge })
                              }
                            >
                              Cancelar cobrança
                            </Button>
                          </>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </>
      )}

      {open?.kind === "new-charge" && (
        <NewCharge today={today} onClose={close} />
      )}
      {open?.kind === "new-expense" && (
        <NewExpense today={today} onClose={close} />
      )}
      {open?.kind === "pay" && (
        <PayDialog charge={open.charge} today={today} onClose={close} />
      )}
      {open?.kind === "edit" && (
        <EditDialog charge={open.charge} onClose={close} />
      )}
      {open?.kind === "message" && (
        <MessageDialog
          name={open.charge.payerName}
          phone={open.charge.payerPhone}
          templates={templates.filter(
            (item) =>
              item.kind ===
              (isOverdue(open.charge, today) ? "atraso" : "vencimento"),
          )}
          values={{
            nome: firstName(open.charge.payerName),
            curso: open.charge.description,
            valor: formatMoney(open.charge.amountCents),
            parcela: `${open.charge.installmentNumber} de ${open.charge.installmentCount}`,
            vencimento: formatDay(open.charge.dueDate),
          }}
          signupId={open.charge.signupId}
          chargeId={open.charge.id}
          targetId={open.charge.id}
          onClose={close}
        />
      )}
      {(open?.kind === "cancel" || open?.kind === "undo") && (
        <Dialog
          title={
            open.kind === "cancel"
              ? "Cancelar esta cobrança?"
              : "Desfazer este pagamento?"
          }
          description={`${open.charge.payerName}, ${formatMoney(open.charge.amountCents)}`}
          onClose={close}
        >
          <p className="text-sm text-stone-700">
            {open.kind === "cancel"
              ? "Ela deixa de contar nos valores a receber. Não é possível reativar; se precisar, crie outra cobrança."
              : "A cobrança volta a aparecer como não paga."}
          </p>
          <Button
            variant="destructive"
            isLoading={pending}
            onClick={() => {
              const command = open.kind === "cancel" ? "cancel" : "undo";
              run(
                () => updateCharge(open.charge.id, { command }),
                command === "cancel"
                  ? "Cobrança cancelada."
                  : "Pagamento desfeito.",
                close,
              );
            }}
          >
            {open.kind === "cancel" ? "Cancelar cobrança" : "Desfazer"}
          </Button>
        </Dialog>
      )}
      {open?.kind === "delete-expense" && (
        <Dialog
          title="Excluir esta despesa?"
          description={`${open.expense.description}, ${formatMoney(open.expense.amountCents)}`}
          onClose={close}
        >
          <p className="text-sm text-stone-700">
            A despesa será apagada para sempre.
          </p>
          <Button
            variant="destructive"
            isLoading={pending}
            onClick={() =>
              run(
                () => deleteExpense(open.expense.id),
                "Despesa excluída.",
                close,
              )
            }
          >
            Excluir despesa
          </Button>
        </Dialog>
      )}
    </AdminPageShell>
  );
}

function PayDialog({
  charge,
  today,
  onClose,
}: {
  charge: Charge;
  today: string;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [paidOn, setPaidOn] = useState(today);
  const [method, setMethod] = useState<(typeof PAYMENT_METHODS)[number]>("Pix");
  return (
    <Dialog
      title="Registrar pagamento"
      description={`${charge.payerName}, ${formatMoney(charge.amountCents)}`}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => updateCharge(charge.id, { command: "pay", paidOn, method }),
            "Pagamento registrado.",
            onClose,
          );
        }}
      >
        <Field
          label="Pago em"
          type="date"
          max={today}
          value={paidOn}
          onChange={(event) => setPaidOn(event.target.value)}
          required
        />
        <SelectField
          label="Forma"
          value={method}
          onChange={(event) => setMethod(event.target.value as typeof method)}
        >
          {PAYMENT_METHODS.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </SelectField>
        <Button type="submit" isLoading={pending}>
          Marcar como paga
        </Button>
      </form>
    </Dialog>
  );
}

function EditDialog({
  charge,
  onClose,
}: {
  charge: Charge;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [value, setValue] = useState(moneyInput(charge.amountCents));
  const [dueDate, setDueDate] = useState(charge.dueDate);
  const amountCents = parseMoney(value);
  return (
    <Dialog
      title="Editar cobrança"
      description={charge.payerName}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!amountCents) return;
          run(
            () =>
              updateCharge(charge.id, {
                command: "edit",
                amountCents,
                dueDate,
              }),
            "Cobrança atualizada.",
            onClose,
          );
        }}
      >
        <Field
          label="Valor (R$)"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
        <Field
          label="Vencimento"
          type="date"
          value={dueDate}
          onChange={(event) => setDueDate(event.target.value)}
          required
        />
        <Button type="submit" isLoading={pending} disabled={!amountCents}>
          Salvar
        </Button>
      </form>
    </Dialog>
  );
}

function NewCharge({ today, onClose }: { today: string; onClose: () => void }) {
  const { pending, run } = useOperation();
  const [form, setForm] = useState({
    payerName: "",
    payerPhone: "",
    description: "",
    value: "",
    count: "1",
    firstDueDate: today,
  });
  const set =
    (key: keyof typeof form) => (event: { target: { value: string } }) =>
      setForm((current) => ({ ...current, [key]: event.target.value }));
  const { plan, text } = describePlan(
    form.value,
    form.count,
    form.firstDueDate,
  );
  return (
    <Dialog
      title="Nova cobrança"
      description="Para supervisão, livros ou alunos que não passaram pelo site."
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!plan) return;
          run(
            () =>
              createCharge({
                ...plan,
                payerName: form.payerName,
                payerPhone: form.payerPhone,
                description: form.description,
              }),
            "Cobrança criada.",
            onClose,
          );
        }}
      >
        <Field
          label="Quem vai pagar"
          value={form.payerName}
          onChange={set("payerName")}
          required
        />
        <Field
          label="WhatsApp com DDD (opcional)"
          type="tel"
          value={form.payerPhone}
          onChange={set("payerPhone")}
        />
        <Field
          label="Referente a"
          placeholder="Ex.: Supervisão de janeiro"
          value={form.description}
          onChange={set("description")}
          required
        />
        <Field
          label="Valor total (R$)"
          inputMode="decimal"
          value={form.value}
          onChange={set("value")}
          required
        />
        <Field
          label="Número de parcelas"
          type="number"
          min={1}
          max={60}
          value={form.count}
          onChange={set("count")}
          required
        />
        <Field
          label="Primeiro vencimento"
          type="date"
          value={form.firstDueDate}
          onChange={set("firstDueDate")}
          required
        />
        <PaymentPreview text={text} />
        <Button type="submit" isLoading={pending} disabled={!plan}>
          Criar cobrança
        </Button>
      </form>
    </Dialog>
  );
}

function NewExpense({
  today,
  onClose,
}: {
  today: string;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<(typeof EXPENSE_CATEGORIES)[number]>(
    EXPENSE_CATEGORIES[0],
  );
  const [value, setValue] = useState("");
  const [spentOn, setSpentOn] = useState(today);
  const amountCents = parseMoney(value);
  return (
    <Dialog title="Nova despesa" onClose={onClose}>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!amountCents) return;
          run(
            () => addExpense({ description, category, amountCents, spentOn }),
            "Despesa registrada.",
            onClose,
          );
        }}
      >
        <Field
          label="Descrição"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          required
        />
        <SelectField
          label="Categoria"
          value={category}
          onChange={(event) =>
            setCategory(event.target.value as typeof category)
          }
        >
          {EXPENSE_CATEGORIES.map((item) => (
            <option key={item}>{item}</option>
          ))}
        </SelectField>
        <Field
          label="Valor (R$)"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
        <Field
          label="Data"
          type="date"
          value={spentOn}
          onChange={(event) => setSpentOn(event.target.value)}
          required
        />
        <Button type="submit" isLoading={pending} disabled={!amountCents}>
          Registrar despesa
        </Button>
      </form>
    </Dialog>
  );
}
