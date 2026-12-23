import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { todayInBrazil } from "@/features/courses/domain/course-timeline";
import { FinanceClient } from "@/features/operations/components/FinanceClient";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import {
  listCharges,
  listExpenses,
  listTemplates,
} from "@/features/operations/server/repository.server";

export const metadata: Metadata = { title: "Financeiro" };
export const dynamic = "force-dynamic";

export default async function FinancePage() {
  await requireAdmin();
  const loaded = await Promise.all([
    listCharges(),
    listExpenses(),
    listTemplates(),
  ]).catch((error: unknown) => ({ error }));
  if (!Array.isArray(loaded))
    return <OperationsUnavailable error={loaded.error} />;
  const [charges, expenses, templates] = loaded;
  return (
    <FinanceClient
      charges={charges}
      expenses={expenses}
      templates={templates}
      today={todayInBrazil()}
    />
  );
}
