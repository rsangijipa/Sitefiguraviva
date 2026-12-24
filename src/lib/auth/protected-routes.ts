export const ADMIN_LOGIN_PATH = "/admin/login";

export function isSafeInternalPath(
  path: string | null | undefined,
): path is string {
  return Boolean(path && path.startsWith("/") && !path.startsWith("//"));
}

export function isAdminLoginPath(pathname: string): boolean {
  return (
    pathname === ADMIN_LOGIN_PATH || pathname.startsWith(`${ADMIN_LOGIN_PATH}/`)
  );
}

export function unauthenticatedProtectedRedirect(
  pathname: string,
): string | null {
  if (pathname.startsWith("/portal")) {
    return `/auth?next=${encodeURIComponent(pathname)}`;
  }

  if (!pathname.startsWith("/admin") || isAdminLoginPath(pathname)) {
    return null;
  }

  const next = isSafeInternalPath(pathname) ? pathname : "/admin";
  return `${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}

export function adminLoginRedirect(nextPath = "/admin"): string {
  const next = isSafeInternalPath(nextPath) ? nextPath : "/admin";
  return `${ADMIN_LOGIN_PATH}?next=${encodeURIComponent(next)}`;
}
