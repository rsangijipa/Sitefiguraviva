import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { todayInBrazil } from "@/features/courses/domain/course-timeline";
import { FinanceClient } from "@/features/operations/components/FinanceClient";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import { PaymentAccounts } from "@/features/operations/components/PaymentAccounts";
import {
  listCharges,
  listCourseOptions,
  listExpenses,
  listSignups,
  listTemplates,
} from "@/features/operations/server/repository.server";
import { UsersManagerClient } from "../users/UsersManagerClient";
import { FinanceTabs, type FinanceTab } from "./FinanceTabs";

export const metadata: Metadata = { title: "Financeiro" };
export const dynamic = "force-dynamic";

export default async function FinancePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await requireAdmin();
  const { tab } = await searchParams;
  const initial: FinanceTab =
    tab === "pagamentos" || tab === "acesso" ? tab : "caixa";
  const loaded = await Promise.all([
    listCharges(),
    listExpenses(),
    listTemplates(),
    listSignups(),
    listCourseOptions(),
  ]).catch((error: unknown) => ({ error }));

  // Uma falha no financeiro não pode impedir o cuidado com os acessos.
  const failed = Array.isArray(loaded) ? null : (
    <OperationsUnavailable key="erro" error={loaded.error} />
  );
  let cash = failed;
  let payments = failed;
  if (Array.isArray(loaded)) {
    const [charges, expenses, templates, signups, courses] = loaded;
    const today = todayInBrazil();
    cash = (
      <FinanceClient
        key="caixa"
        charges={charges}
        expenses={expenses}
        templates={templates}
        today={today}
      />
    );
    payments = (
      <PaymentAccounts
        key="pagamentos"
        signups={signups}
        charges={charges}
        courses={courses}
        today={today}
      />
    );
  }

  return (
    <FinanceTabs
      initial={initial}
      cash={cash}
      payments={payments}
      access={<UsersManagerClient key="acesso" />}
    />
  );
}
