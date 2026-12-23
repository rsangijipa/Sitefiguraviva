import "@testing-library/jest-dom";

if (typeof globalThis.IntersectionObserver === "undefined") {
  globalThis.IntersectionObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
}

// O código do EAD está oculto, não removido: as suítes dele continuam rodando
// com a chave ligada. Os testes do modo de lançamento simulam a chave desligada.
process.env.NEXT_PUBLIC_EAD_ENABLED =
  process.env.NEXT_PUBLIC_EAD_ENABLED || "true";

process.env.NEXT_PUBLIC_SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://example.supabase.co";
process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "test-anon-key";
process.env.SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || "test-service-role-key";

if (
  typeof global.fetch === "undefined" &&
  typeof globalThis.fetch !== "undefined"
) {
  global.fetch = globalThis.fetch;
}
