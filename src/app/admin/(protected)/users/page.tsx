import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/auth/server";
import { EAD_ENABLED } from "@/config/ead";
import { UsersManagerClient } from "./UsersManagerClient";

export const metadata: Metadata = { title: "Contas de acesso" };
export const dynamic = "force-dynamic";

export default async function AccountsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string | string[] }>;
}) {
  await requireAdmin();
  if (!EAD_ENABLED) {
    const { tab } = await searchParams;
    redirect(
      `/admin/financeiro?tab=${tab === "pagamentos" ? "pagamentos" : "acesso"}`,
    );
  }
  return <UsersManagerClient />;
}
