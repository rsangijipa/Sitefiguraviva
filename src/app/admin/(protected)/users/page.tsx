import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { EAD_ENABLED } from "@/config/ead";
import { todayInBrazil } from "@/features/courses/domain/course-timeline";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import { PaymentAccounts } from "@/features/operations/components/PaymentAccounts";
import {
  listCharges,
  listCourseOptions,
  listSignups,
} from "@/features/operations/server/repository.server";
import { AccountsTabs } from "./AccountsTabs";
import { UsersManagerClient } from "./UsersManagerClient";

export const metadata: Metadata = { title: "Contas de acesso" };
export const dynamic = "force-dynamic";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await requireAdmin();
  const { tab } = await searchParams;
  // Uma falha no financeiro não pode impedir o cuidado com os acessos.
  const loaded = await Promise.all([
    listSignups(),
    listCharges(),
    listCourseOptions(),
  ]).catch((error: unknown) => ({ error }));
  return (
    <AccountsTabs
      initial={
        tab === "pagamentos" || (!EAD_ENABLED && tab !== "acesso")
          ? "pagamentos"
          : "acesso"
      }
      payments={
        Array.isArray(loaded) ? (
          <PaymentAccounts
            signups={loaded[0]}
            charges={loaded[1]}
            courses={loaded[2]}
            today={todayInBrazil()}
          />
        ) : (
          <OperationsUnavailable error={loaded.error} />
        )
      }
      access={<UsersManagerClient />}
    />
  );
}
