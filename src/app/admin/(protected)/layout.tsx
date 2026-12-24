import { requireAdmin } from "@/lib/auth/server";
import AdminShell from "./AdminShell";
import { headers } from "next/headers"; // Used to force dynamic if needed, but cookies() implies dynamic.
import { RequireRole } from "@/components/system/RequireRole";

export const dynamic = "force-dynamic";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // This call is the Gatekeeper.
  // Missing sessions go to /admin/login; a signed-in non-admin goes to the portal.
  await requireAdmin();

  return (
    <AdminShell>
      <RequireRole roles={["admin"]}>{children}</RequireRole>
    </AdminShell>
  );
}
