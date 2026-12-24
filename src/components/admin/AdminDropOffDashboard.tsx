import { Users, BookOpen, ClipboardList, UserPlus } from "lucide-react";
import type { AdminDashboardKpisData } from "@/lib/metrics/kpi";

type AdminDropOffDashboardProps = {
  kpis: AdminDashboardKpisData | null;
  error?: string;
};

const cards = [
  { key: "totalUsers", label: "Pessoas cadastradas", icon: Users },
  { key: "accessGranted", label: "Matrículas ativas", icon: UserPlus },
  { key: "publishedCourses", label: "Cursos publicados", icon: BookOpen },
  {
    key: "submissionsToGrade",
    label: "Entregas para corrigir",
    icon: ClipboardList,
  },
] as const;

export default function AdminDropOffDashboard({
  kpis,
  error,
}: AdminDropOffDashboardProps) {
  const hasAnyCount =
    !!kpis &&
    (kpis.totalUsers > 0 ||
      kpis.accessGranted > 0 ||
      kpis.publishedCourses > 0 ||
      kpis.submissionsToGrade > 0);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-serif font-bold text-stone-900">
          Análise de Retenção
        </h1>
        <p className="text-stone-500 text-sm">
          Números lidos do cadastro, das matrículas e das avaliações no
          Supabase.
        </p>
      </div>

      {error ? (
        <p className="rounded-2xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          Não foi possível carregar os indicadores: {error}
        </p>
      ) : null}

      {!error && !hasAnyCount ? (
        <p className="rounded-2xl border border-stone-100 bg-white p-6 text-sm text-stone-600">
          Ainda não há série de retenção. Os indicadores aparecem quando
          existirem pessoas, matrículas ou entregas no banco.
        </p>
      ) : null}

      {kpis ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <div
              key={card.key}
              className="rounded-2xl border border-stone-100 bg-white p-6 shadow-sm"
            >
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-stone-50 text-stone-400">
                <card.icon size={20} />
              </div>
              <div className="text-2xl font-bold text-stone-800">
                {kpis[card.key]}
              </div>
              <div className="mt-1 text-xs font-medium uppercase tracking-wider text-stone-500">
                {card.label}
              </div>
            </div>
          ))}
        </div>
      ) : null}

      <div className="rounded-3xl border border-stone-100 bg-white p-8 shadow-sm">
        <h2 className="text-lg font-bold text-stone-800">Funil de conteúdo</h2>
        <p className="mt-2 text-sm text-stone-500">
          Ainda não há série de retenção por aula. Esta área permanece vazia até
          existir uma consulta real de progresso.
        </p>
      </div>
    </div>
  );
}
