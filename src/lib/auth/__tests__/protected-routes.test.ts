import {
  adminLoginRedirect,
  isAdminLoginPath,
  isSafeInternalPath,
  unauthenticatedProtectedRedirect,
} from "../protected-routes";

describe("protected route redirects", () => {
  it("lets the dedicated admin login page through without a session", () => {
    expect(isAdminLoginPath("/admin/login")).toBe(true);
    expect(unauthenticatedProtectedRedirect("/admin/login")).toBeNull();
  });

  it("sends unauthenticated admin pages to /admin/login", () => {
    expect(unauthenticatedProtectedRedirect("/admin")).toBe(
      "/admin/login?next=%2Fadmin",
    );
    expect(unauthenticatedProtectedRedirect("/admin/users")).toBe(
      "/admin/login?next=%2Fadmin%2Fusers",
    );
  });

  it("keeps portal redirects on the unified /auth login", () => {
    expect(unauthenticatedProtectedRedirect("/portal")).toBe(
      "/auth?next=%2Fportal",
    );
  });

  it("rejects open redirects in the next parameter", () => {
    expect(isSafeInternalPath("https://evil.example")).toBe(false);
    expect(isSafeInternalPath("//evil.example")).toBe(false);
    expect(adminLoginRedirect("//evil.example")).toBe(
      "/admin/login?next=%2Fadmin",
    );
  });
});
