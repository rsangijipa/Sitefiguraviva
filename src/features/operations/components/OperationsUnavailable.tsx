import { AlertCircle } from "lucide-react";

/** Mostra a falha em vez de zeros, que pareceriam um financeiro vazio. */
export function OperationsUnavailable({ error }: { error: unknown }) {
  const code = (error as { code?: string } | null)?.code;
  const missing = code === "42P01" || code === "PGRST205";
  console.error("[operations] load failed", code ?? "unknown");
  return (
    <div
      role="alert"
      className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-5 text-amber-900"
    >
      <AlertCircle size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
      <div>
        <h1 className="font-bold">
          {missing
            ? "Esta área ainda não foi ativada"
            : "Não foi possível carregar os dados"}
        </h1>
        <p className="mt-1 text-sm">
          {missing
            ? "Falta aplicar a atualização do banco de dados que cria inscrições, financeiro e mensagens."
            : "Atualize a página em instantes. Nenhuma informação foi perdida."}
        </p>
      </div>
    </div>
  );
}
