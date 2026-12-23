import { createHash } from "node:crypto";
import { THEME_INIT_SCRIPT } from "../theme-init.shared";
import { protectedContentSecurityPolicy } from "../security-policy";
it("requires a nonce and prevents inline/eval scripts in production", () => {
  const policy = protectedContentSecurityPolicy("safeNonce123");
  const scripts = policy
    .split(";")
    .find((value) => value.trim().startsWith("script-src"));
  expect(scripts).toContain("'nonce-safeNonce123'");
  expect(scripts).toContain("'strict-dynamic'");
  expect(scripts).not.toContain("'unsafe-inline'");
  expect(scripts).not.toContain("'unsafe-eval'");
  expect(policy).toContain("object-src 'none'");
  expect(policy).toContain("form-action 'self'");
});
it("does not interpolate arbitrary policy text", () => {
  expect(() => protectedContentSecurityPolicy("x'; script-src *")).toThrow();
  expect(protectedContentSecurityPolicy("safe", true)).toContain(
    "'unsafe-eval'",
  );
});

import { contentSecurityPolicy } from "../security-policy.shared";
it("shares resource directives between static and nonce-protected routes", () => {
  const common = (policy: string) =>
    policy.split(";").filter((rule) => !rule.trim().startsWith("script-src"));
  expect(common(contentSecurityPolicy())).toEqual(
    common(protectedContentSecurityPolicy("safe")),
  );
  expect(contentSecurityPolicy()).not.toContain("unsafe-eval");
  expect(contentSecurityPolicy()).toContain(
    "media-src 'self' blob: data: https://*.supabase.co",
  );
});

it("allows the inline theme script by hash, only where a nonce is required", () => {
  const hash = `'sha256-${createHash("sha256").update(THEME_INIT_SCRIPT).digest("base64")}'`;
  expect(protectedContentSecurityPolicy("safe")).toContain(hash);
  // Um hash na política pública anularia o 'unsafe-inline' dela.
  expect(contentSecurityPolicy()).not.toContain("sha256-");
});
