/** @jest-environment node */
const rpc = jest.fn();
const rateLimit = jest.fn();
jest.mock("server-only", () => ({}), { virtual: true });
jest.mock("next/headers", () => ({ headers: async () => new Headers() }));
jest.mock("@/infrastructure/supabase/server", () => ({
  createSupabaseServiceClient: () => ({ rpc }),
}));
jest.mock("@/lib/rateLimit", () => ({
  getClientIdentifier: () => "test",
  rateLimit: (...args: unknown[]) => rateLimit(...args),
  RateLimitPresets: { PUBLIC_SIGNUP: { maxRequests: 8, windowMs: 1 } },
}));

import { submitPublicSignup } from "../public-signup";

const valid = {
  courseId: "curso",
  fullName: "Ana  Souza",
  phone: "(55) 99999-8888",
  email: "Ana@Exemplo.com",
  profession: "",
  city: "",
  message: "",
  consent: true as const,
};

describe("submitPublicSignup", () => {
  beforeEach(() => {
    rpc.mockReset().mockResolvedValue({ error: null });
    rateLimit.mockReset().mockResolvedValue({ allowed: true });
    jest.spyOn(console, "error").mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it("normaliza telefone, nome e e-mail antes de gravar", async () => {
    await expect(submitPublicSignup(valid)).resolves.toEqual({ success: true });
    expect(rpc).toHaveBeenCalledWith(
      "submit_course_signup",
      expect.objectContaining({
        p_phone: "+5555999998888",
        p_name: "Ana Souza",
        p_email: "ana@exemplo.com",
      }),
    );
  });

  it("aponta o campo errado e exige consentimento, sem gravar", async () => {
    const result = await submitPublicSignup({
      ...valid,
      phone: "9999",
      consent: false as unknown as true,
    });
    expect(result.success).toBe(false);
    expect(Object.keys(result.fields ?? {}).sort()).toEqual([
      "consent",
      "phone",
    ]);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("descarta robôs sem avisar e sem gravar", async () => {
    await expect(
      submitPublicSignup({ ...valid, website: "http://spam" }),
    ).resolves.toEqual({ success: true });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("respeita o limite de envios", async () => {
    rateLimit.mockResolvedValue({ allowed: false });
    expect((await submitPublicSignup(valid)).success).toBe(false);
    expect(rpc).not.toHaveBeenCalled();
  });

  it("explica inscrições encerradas e nunca finge sucesso em falha", async () => {
    rpc.mockResolvedValueOnce({ error: { message: "Enrollment closed" } });
    expect((await submitPublicSignup(valid)).error).toMatch(/encerradas/);
    rpc.mockResolvedValueOnce({ error: { message: "x", code: "PGRST202" } });
    expect((await submitPublicSignup(valid)).success).toBe(false);
  });
});
