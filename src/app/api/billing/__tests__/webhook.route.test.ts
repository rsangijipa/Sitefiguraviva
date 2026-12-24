import { activateEnrollmentFromStripe } from "@/lib/auth/enrollment-service";
import { logAudit } from "@/lib/audit";

const constructEventMock = jest.fn();
const insertMock = jest.fn();
const selectStatusMock = jest.fn();
const updateEqMock = jest.fn();
const enrollmentLookupMock = jest.fn();

jest.mock("@/lib/stripe", () => ({
  getStripe: () => ({
    webhooks: {
      constructEvent: constructEventMock,
    },
  }),
}));

jest.mock("@/infrastructure/supabase/server", () => ({
  createSupabaseServiceClient: () => ({
    from: (table: string) => {
      if (table === "stripe_webhook_events") {
        return {
          insert: (...args: unknown[]) => insertMock(...args),
          select: () => ({
            eq: () => ({
              maybeSingle: () => selectStatusMock(),
            }),
          }),
          update: () => ({
            eq: (...args: unknown[]) => updateEqMock(...args),
          }),
        };
      }
      return {
        select: () => ({
          eq: () => ({
            limit: () => ({
              maybeSingle: () => enrollmentLookupMock(),
            }),
          }),
        }),
      };
    },
  }),
}));

jest.mock("@/lib/auth/enrollment-service", () => ({
  activateEnrollmentFromStripe: jest.fn(),
  writeEnrollmentMirror: jest.fn(),
}));

jest.mock("@/lib/logging", () => ({
  logSystemError: jest.fn(),
}));

jest.mock("@/lib/audit", () => ({
  logAudit: jest.fn(),
}));

jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: any, init?: any) => ({
      body,
      status: init?.status ?? 200,
    }),
  },
}));

describe("billing webhook route", () => {
  let POST: (req: any) => Promise<any>;

  beforeAll(async () => {
    ({ POST } = await import("@/app/api/billing/webhook/route"));
  });

  beforeEach(() => {
    jest.clearAllMocks();
    process.env.STRIPE_BILLING_MODE = "test";
    process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
    delete process.env.VERCEL_ENV;

    insertMock.mockResolvedValue({ error: null });
    selectStatusMock.mockResolvedValue({ data: { status: "processing" } });
    updateEqMock.mockResolvedValue({ error: null });
    enrollmentLookupMock.mockResolvedValue({ data: null });
  });

  function makeRequest() {
    return {
      text: async () => JSON.stringify({ ok: true }),
      headers: {
        get: () => "sig_test",
      },
    } as any;
  }

  it("activates one-time enrollment only when checkout payment is paid", async () => {
    constructEventMock.mockReturnValue({
      id: "evt_paid",
      type: "checkout.session.completed",
      created: 1,
      livemode: false,
      data: {
        object: {
          id: "cs_paid",
          mode: "payment",
          payment_status: "paid",
          metadata: { uid: "u1", courseId: "c1" },
        },
      },
    });

    await POST(makeRequest());

    expect(activateEnrollmentFromStripe).toHaveBeenCalledWith(
      expect.objectContaining({
        uid: "u1",
        courseId: "c1",
        sessionId: "cs_paid",
        isSubscription: false,
        paymentStatus: "paid",
      }),
    );
    expect(logAudit).not.toHaveBeenCalledWith(
      expect.objectContaining({ action: "billing.activation_deferred" }),
    );
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({ id: "evt_paid", status: "processing" }),
    );
  });

  it("rejects a live event before any financial write", async () => {
    constructEventMock.mockReturnValue({
      id: "evt_live",
      livemode: true,
      type: "checkout.session.completed",
    });
    expect((await POST(makeRequest())).status).toBe(403);
    expect(insertMock).not.toHaveBeenCalled();
    expect(activateEnrollmentFromStripe).not.toHaveBeenCalled();
  });

  it("defers activation and writes audit when checkout is not paid", async () => {
    constructEventMock.mockReturnValue({
      id: "evt_unpaid",
      type: "checkout.session.completed",
      created: 1,
      livemode: false,
      data: {
        object: {
          id: "cs_unpaid",
          mode: "payment",
          payment_status: "unpaid",
          metadata: { uid: "u2", courseId: "c2" },
        },
      },
    });

    await POST(makeRequest());

    expect(activateEnrollmentFromStripe).not.toHaveBeenCalled();
    expect(logAudit).toHaveBeenCalledWith(
      expect.objectContaining({
        action: "billing.activation_deferred",
      }),
    );
  });

  it("does not repeat enrollment writes when the same event is delivered twice", async () => {
    constructEventMock.mockReturnValue({
      id: "evt_paid",
      type: "checkout.session.completed",
      created: 1,
      livemode: false,
      data: {
        object: {
          id: "cs_paid",
          mode: "payment",
          payment_status: "paid",
          metadata: { uid: "u1", courseId: "c1" },
        },
      },
    });
    insertMock.mockResolvedValue({ error: { code: "23505" } });
    selectStatusMock.mockResolvedValue({ data: { status: "done" } });

    const result = await POST(makeRequest());

    expect(result.body).toEqual({ received: true, status: "already_done" });
    expect(activateEnrollmentFromStripe).not.toHaveBeenCalled();
  });
});
