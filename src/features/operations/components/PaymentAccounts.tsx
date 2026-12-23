"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check } from "lucide-react";
import { AdminPageShell } from "@/components/admin/AdminPageShell";
import { Button } from "@/components/ui/Button";
import {
  createSignupCharges,
  updateCharge,
} from "@/app/actions/admin/operations";
import { formatPhone } from "@/lib/whatsapp";
import {
  buildAccounts,
  type AccountSituation,
  type PaymentAccount,
} from "../domain/accounts";
import {
  formatDay,
  formatMoney,
  isOverdue,
  moneyInput,
} from "../domain/finance";
import type { Charge, Signup } from "../domain/types";
import { PayDialog } from "./PayDialog";
import { describePlan } from "./payment-plan";
import {
  Dialog,
  Empty,
  Field,
  FilterTabs,
  PaymentPreview,
  Pill,
  useOperation,
} from "./shared";

const SITUATION: Record<
  AccountSituation,
  { label: string; tone: "red" | "amber" | "green" | "blue" | "gray" }
> = {
  atrasado: { label: "Em atraso", tone: "red" },
  sem_parcelas: { label: "Sem parcelas", tone: "amber" },
  em_dia: { label: "Em dia", tone: "blue" },
  quitado: { label: "Quitado", tone: "green" },
  cancelado: { label: "Inscrição cancelada", tone: "gray" },
};

interface CourseOption {
  id: string;
  totalPriceCents: number | null;
  installments: number | null;
}

type Open =
  | { kind: "pay" | "undo"; charge: Charge }
  | { kind: "plan"; account: PaymentAccount };

/** Quem pagou e quem não pagou, parcela por parcela, com baixa manual. */
export function PaymentAccounts({
  signups,
  charges,
  courses,
  today,
}: {
  signups: Signup[];
  charges: Charge[];
  courses: CourseOption[];
  today: string;
}) {
  const [filter, setFilter] = useState<AccountSituation | "todos">("todos");
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState<Open | null>(null);
  const { pending, run } = useOperation();
  const close = () => setOpen(null);

  const accounts = useMemo(
    () => buildAccounts(signups, charges, today),
    [signups, charges, today],
  );
  const waiting = signups.filter(
    (signup) => signup.status === "nova" || signup.status === "em_contato",
  ).length;
  const term = search.trim().toLocaleLowerCase("pt-BR");
  const visible = accounts.filter(
    (account) =>
      (filter === "todos" || account.situation === filter) &&
      (!term ||
        `${account.name} ${account.description} ${account.phone ?? ""} ${account.email ?? ""}`
          .toLocaleLowerCase("pt-BR")
          .includes(term)),
  );
  const count = (situation: AccountSituation) =>
    accounts.filter((account) => account.situation === situation).length;

  return (
    <AdminPageShell
      title="Pagamentos dos inscritos"
      description="Veja quem pagou cada parcela e marque os pagamentos conforme receber. O que você marca aqui aparece também no Financeiro."
    >
      {waiting > 0 && (
        <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          {waiting === 1
            ? "Há 1 inscrição para confirmar."
            : `Há ${waiting} inscrições para confirmar.`}{" "}
          As parcelas são criadas na confirmação.{" "}
          <Link
            href="/admin/inscricoes"
            className="font-bold underline underline-offset-2"
          >
            Abrir Inscrições
          </Link>
        </p>
      )}
      <FilterTabs<AccountSituation | "todos">
        label="Situação do pagamento"
        value={filter}
        onChange={setFilter}
        options={[
          { value: "todos", label: "Todos", count: accounts.length },
          { value: "atrasado", label: "Em atraso", count: count("atrasado") },
          { value: "em_dia", label: "Em dia", count: count("em_dia") },
          { value: "quitado", label: "Quitados", count: count("quitado") },
          {
            value: "sem_parcelas",
            label: "Sem parcelas",
            count: count("sem_parcelas"),
          },
        ]}
      />
      <Field
        label="Buscar"
        type="search"
        placeholder="Nome, curso ou telefone"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />

      {visible.length === 0 ? (
        <Empty>
          {accounts.length === 0
            ? "Ninguém por aqui ainda. As pessoas aparecem quando você confirma uma inscrição."
            : "Ninguém nesta situação."}
        </Empty>
      ) : (
        <ul className="space-y-3">
          {visible.map((account) => (
            <li
              key={account.key}
              className="rounded-2xl border border-stone-200 bg-white p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-bold text-stone-800 break-words">
                    {account.name}
                  </h2>
                  <p className="text-sm font-semibold text-primary break-words">
                    {account.description}
                  </p>
                  <p className="text-sm text-stone-600 break-words">
                    {[formatPhone(account.phone), account.email]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <Pill tone={SITUATION[account.situation].tone}>
                  {SITUATION[account.situation].label}
                </Pill>
              </div>

              {account.charges.length === 0 ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-stone-100 p-3 text-sm text-stone-700">
                  Confirmada sem cobrança (bolsa ou cortesia).
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setOpen({ kind: "plan", account })}
                  >
                    Criar parcelas
                  </Button>
                </div>
              ) : (
                <>
                  <p className="mt-3 text-sm text-stone-700">
                    <strong>
                      {account.paidCount} de {account.charges.length}
                    </strong>{" "}
                    {account.charges.length === 1
                      ? "parcela paga"
                      : "parcelas pagas"}{" "}
                    · {formatMoney(account.paidCents)} de{" "}
                    {formatMoney(account.totalCents)}
                    {account.overdueCents > 0 && (
                      <span className="font-semibold text-red-800">
                        {" "}
                        · {formatMoney(account.overdueCents)} em atraso
                      </span>
                    )}
                  </p>
                  <div
                    aria-hidden="true"
                    className="mt-2 h-2 overflow-hidden rounded-full bg-stone-200"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{
                        width: `${(account.paidCents / account.totalCents) * 100}%`,
                      }}
                    />
                  </div>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                    {account.charges.map((charge) => {
                      const paid = charge.status === "paga";
                      const late = isOverdue(charge, today);
                      const label = `parcela ${charge.installmentNumber} de ${account.name}`;
                      return (
                        <li
                          key={charge.id}
                          className={`flex items-center justify-between gap-2 rounded-lg border p-2.5 text-sm ${
                            paid
                              ? "border-green-200 bg-green-50"
                              : late
                                ? "border-red-200 bg-red-50"
                                : "border-stone-200"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-semibold tabular-nums text-stone-800">
                              {charge.installmentNumber}ª ·{" "}
                              {formatMoney(charge.amountCents)}
                            </p>
                            <p
                              className={`text-xs ${paid ? "text-green-900" : late ? "font-semibold text-red-800" : "text-stone-600"}`}
                            >
                              {paid
                                ? `Paga em ${formatDay(charge.paidOn!)}${charge.paymentMethod ? `, ${charge.paymentMethod}` : ""}`
                                : `${late ? "Venceu" : "Vence"} em ${formatDay(charge.dueDate)}`}
                            </p>
                          </div>
                          {paid ? (
                            <button
                              type="button"
                              aria-label={`Desfazer pagamento da ${label}`}
                              onClick={() => setOpen({ kind: "undo", charge })}
                              className="min-h-10 shrink-0 rounded-md px-2 text-xs font-semibold text-stone-700 underline underline-offset-2 hover:text-primary"
                            >
                              Desfazer
                            </button>
                          ) : (
                            <button
                              type="button"
                              aria-label={`Marcar como paga a ${label}`}
                              onClick={() => setOpen({ kind: "pay", charge })}
                              className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-md bg-primary px-3 text-xs font-bold text-white hover:bg-primary-dark"
                            >
                              <Check size={14} aria-hidden="true" /> Pagou
                            </button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      {open?.kind === "pay" && (
        <PayDialog charge={open.charge} today={today} onClose={close} />
      )}
      {open?.kind === "undo" && (
        <Dialog
          title="Desfazer este pagamento?"
          description={`${open.charge.payerName}, ${formatMoney(open.charge.amountCents)}`}
          onClose={close}
        >
          <p className="text-sm text-stone-700">
            A parcela volta a aparecer como não paga.
          </p>
          <Button
            variant="destructive"
            isLoading={pending}
            onClick={() =>
              run(
                () => updateCharge(open.charge.id, { command: "undo" }),
                "Pagamento desfeito.",
                close,
              )
            }
          >
            Desfazer
          </Button>
        </Dialog>
      )}
      {open?.kind === "plan" && (
        <PlanDialog
          account={open.account}
          course={courses.find((item) => item.id === open.account.courseId)}
          today={today}
          onClose={close}
        />
      )}
    </AdminPageShell>
  );
}

function PlanDialog({
  account,
  course,
  today,
  onClose,
}: {
  account: PaymentAccount;
  course?: CourseOption;
  today: string;
  onClose: () => void;
}) {
  const { pending, run } = useOperation();
  const [value, setValue] = useState(
    course?.totalPriceCents ? moneyInput(course.totalPriceCents) : "",
  );
  const [count, setCount] = useState(String(course?.installments || 1));
  const [firstDueDate, setFirstDueDate] = useState(today);
  const { plan, text } = describePlan(value, count, firstDueDate);
  return (
    <Dialog
      title="Criar parcelas"
      description={`${account.name}, ${account.description}`}
      onClose={onClose}
    >
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          if (!plan) return;
          run(
            () => createSignupCharges(account.signupId!, plan),
            "Parcelas criadas.",
            onClose,
          );
        }}
      >
        <Field
          label="Valor combinado (R$)"
          inputMode="decimal"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          required
        />
        <Field
          label="Número de parcelas"
          type="number"
          min={1}
          max={60}
          value={count}
          onChange={(event) => setCount(event.target.value)}
          required
        />
        <Field
          label="Primeiro vencimento"
          type="date"
          value={firstDueDate}
          onChange={(event) => setFirstDueDate(event.target.value)}
          required
        />
        <PaymentPreview text={text} />
        <Button type="submit" isLoading={pending} disabled={!plan}>
          Criar parcelas
        </Button>
      </form>
    </Dialog>
  );
}
