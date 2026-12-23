import { isOverdue } from "./finance";
import type { Charge, Signup } from "./types";

export type AccountSituation =
  | "atrasado"
  | "em_dia"
  | "quitado"
  | "sem_parcelas"
  | "cancelado";

/** Uma pessoa em um curso (ou cobrança avulsa), com as suas parcelas. */
export interface PaymentAccount {
  key: string;
  signupId: string | null;
  courseId: string | null;
  name: string;
  phone: string | null;
  email: string | null;
  description: string;
  charges: Charge[];
  situation: AccountSituation;
  paidCount: number;
  paidCents: number;
  totalCents: number;
  overdueCents: number;
}

const ORDER: AccountSituation[] = [
  "atrasado",
  "sem_parcelas",
  "em_dia",
  "quitado",
  "cancelado",
];

/**
 * Agrupa as parcelas por inscrição. Entram as inscrições confirmadas e
 * qualquer uma que já tenha pagamento; parcelas canceladas não contam.
 */
export function buildAccounts(
  signups: Signup[],
  charges: Charge[],
  today: string,
): PaymentAccount[] {
  const groups = new Map<string, Charge[]>();
  for (const charge of charges) {
    if (charge.status === "cancelada") continue;
    const key =
      charge.signupId ??
      JSON.stringify([
        charge.payerName,
        charge.payerPhone,
        charge.description,
        charge.installmentCount,
      ]);
    groups.set(key, [...(groups.get(key) ?? []), charge]);
  }
  const build = (
    key: string,
    person: Omit<
      PaymentAccount,
      | "key"
      | "charges"
      | "situation"
      | "paidCount"
      | "paidCents"
      | "totalCents"
      | "overdueCents"
    >,
    cancelled: boolean,
  ): PaymentAccount => {
    const items = [...(groups.get(key) ?? [])].sort(
      (a, b) =>
        a.dueDate.localeCompare(b.dueDate) ||
        a.installmentNumber - b.installmentNumber,
    );
    const sum = (list: Charge[]) =>
      list.reduce((total, item) => total + item.amountCents, 0);
    const paid = items.filter((item) => item.status === "paga");
    const overdue = items.filter((item) => isOverdue(item, today));
    return {
      ...person,
      key,
      charges: items,
      situation: cancelled
        ? "cancelado"
        : !items.length
          ? "sem_parcelas"
          : overdue.length
            ? "atrasado"
            : paid.length === items.length
              ? "quitado"
              : "em_dia",
      paidCount: paid.length,
      paidCents: sum(paid),
      totalCents: sum(items),
      overdueCents: sum(overdue),
    };
  };

  const accounts: PaymentAccount[] = [];
  const known = new Set<string>();
  for (const signup of signups) {
    known.add(signup.id);
    if (signup.status !== "confirmada" && !groups.has(signup.id)) continue;
    accounts.push(
      build(
        signup.id,
        {
          signupId: signup.id,
          courseId: signup.courseId,
          name: signup.fullName,
          phone: signup.phone,
          email: signup.email,
          description: signup.courseTitle,
        },
        signup.status === "cancelada",
      ),
    );
  }
  for (const [key, [first]] of groups) {
    if (known.has(key)) continue;
    accounts.push(
      build(
        key,
        {
          signupId: first.signupId,
          courseId: null,
          name: first.payerName,
          phone: first.payerPhone,
          email: null,
          description: first.description,
        },
        false,
      ),
    );
  }
  return accounts.sort(
    (a, b) =>
      ORDER.indexOf(a.situation) - ORDER.indexOf(b.situation) ||
      a.name.localeCompare(b.name, "pt-BR"),
  );
}
