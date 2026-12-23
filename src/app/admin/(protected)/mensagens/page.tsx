import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth/server";
import { MessagesClient } from "@/features/operations/components/MessagesClient";
import { OperationsUnavailable } from "@/features/operations/components/OperationsUnavailable";
import {
  listTemplates,
  loadDailyOverview,
} from "@/features/operations/server/repository.server";

export const metadata: Metadata = { title: "WhatsApp" };
export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  await requireAdmin();
  const loaded = await Promise.all([
    loadDailyOverview(),
    listTemplates(),
  ]).catch((error: unknown) => ({ error }));
  if (!Array.isArray(loaded))
    return <OperationsUnavailable error={loaded.error} />;
  const [overview, templates] = loaded;
  return <MessagesClient contacts={overview.contacts} templates={templates} />;
}
