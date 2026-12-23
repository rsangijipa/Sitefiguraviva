import { EAD_ENABLED } from "@/config/ead";

export type AuthIntent = "student" | "admin";

type SearchParamsReader = Pick<URLSearchParams, "get">;

export function getAuthIntent(searchParams: SearchParamsReader): AuthIntent {
  // Sem o portal, a única entrada existente é a administrativa.
  if (!EAD_ENABLED) return "admin";

  const explicitIntent = searchParams.get("intent");
  const nextPath = searchParams.get("next");

  if (explicitIntent === "admin" || nextPath?.startsWith("/admin")) {
    return "admin";
  }

  return "student";
}

export function getSafeNextPath(
  nextPath: string | null | undefined,
  role: string | null | undefined,
): string {
  const fallback = role === "admin" ? "/admin" : "/portal";

  if (
    !nextPath ||
    !nextPath.startsWith("/") ||
    nextPath.startsWith("//") ||
    nextPath.includes("\\")
  ) {
    return fallback;
  }

  if (nextPath.startsWith("/admin") && role !== "admin") {
    return "/portal";
  }

  if (role === "admin" && !nextPath.startsWith("/admin")) {
    return "/admin";
  }

  return nextPath;
}
