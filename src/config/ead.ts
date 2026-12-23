/**
 * Chave única do portal EAD.
 *
 * Desligada por padrão: o site e o painel escondem tudo o que remete ao EAD,
 * sem apagar código. Para religar, defina NEXT_PUBLIC_EAD_ENABLED=true no
 * ambiente e publique novamente (a variável é embutida no build).
 */
export const EAD_ENABLED = process.env.NEXT_PUBLIC_EAD_ENABLED === "true";

/** Telas do painel que só fazem sentido com o portal EAD ligado. */
const EAD_ADMIN_PATHS = [
  "/admin/analytics",
  "/admin/applications",
  "/admin/approvals",
  "/admin/assessments",
  "/admin/community",
  "/admin/enrollments",
  "/admin/events",
  "/admin/gamification",
  "/admin/recursos",
  "/admin/utilities",
];

export function isEadAdminPath(pathname: string): boolean {
  return (
    EAD_ADMIN_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    ) ||
    /^\/admin\/courses\/[^/]+\/(builder|lessons|materials)(\/|$)/.test(pathname)
  );
}

/**
 * Destino de uma rota do EAD enquanto o portal está oculto, ou null quando a
 * rota não pertence ao EAD.
 */
export function hiddenEadRedirect(
  pathname: string,
  searchParams?: Pick<URLSearchParams, "get">,
): string | null {
  if (/^\/portal(\/|$)/.test(pathname)) return "/";
  if (/^\/(auth\/)?signup(\/|$)/.test(pathname)) return "/formacoes";
  if (pathname === "/auth" && searchParams?.get("mode") === "signup")
    return "/formacoes";
  // Retornos do pagamento online, que só existe junto com a conta de aluno.
  if (/^\/inscricao\/[^/]+\/(sucesso|cancelado)(\/|$)/.test(pathname))
    return "/formacoes";
  if (isEadAdminPath(pathname)) return "/admin";
  return null;
}
