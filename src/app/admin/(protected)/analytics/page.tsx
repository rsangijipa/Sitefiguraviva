import AdminDropOffDashboard from "@/components/admin/AdminDropOffDashboard";
import { getAdminDashboardKPIs } from "@/app/actions/metrics";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const result = await getAdminDashboardKPIs();

  return (
    <div className="p-6">
      <AdminDropOffDashboard
        kpis={result.success ? (result.data ?? null) : null}
        error={result.success ? undefined : result.error}
      />
    </div>
  );
}
