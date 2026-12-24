import { NextRequest, NextResponse } from "next/server";
import {
  isStripeTestBillingEnabled,
  STRIPE_DISABLED_MESSAGE,
} from "@/lib/billing-mode";
import { getStripe } from "@/lib/stripe";
import Stripe from "stripe";
import {
  computeAccessStatus,
  AccessStatus,
  PaymentStatus,
  StripeSubscriptionStatus,
} from "@/lib/enrollmentStatus";
import {
  activateEnrollmentFromStripe,
  writeEnrollmentMirror,
} from "@/lib/auth/enrollment-service";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import { logSystemError } from "@/lib/logging";
import { logAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type EnrollmentLookup = {
  user_id: string | null;
  course_id: string;
  payment_status: PaymentStatus | null;
  status: AccessStatus | string | null;
};

async function findEnrollmentBySubscription(subscriptionId: string) {
  const supabase = createSupabaseServiceClient();
  const bySubscription = await supabase
    .from("enrollments")
    .select("user_id,course_id,payment_status,status")
    .eq("subscription_id", subscriptionId)
    .limit(1)
    .maybeSingle();
  if (bySubscription.data) return bySubscription.data as EnrollmentLookup;
  const bySource = await supabase
    .from("enrollments")
    .select("user_id,course_id,payment_status,status")
    .eq("source_ref", subscriptionId)
    .limit(1)
    .maybeSingle();
  return (bySource.data as EnrollmentLookup | null) ?? null;
}

async function claimWebhookEvent(event: Stripe.Event) {
  const supabase = createSupabaseServiceClient();
  const inserted = await supabase.from("stripe_webhook_events").insert({
    id: event.id,
    type: event.type,
    livemode: event.livemode,
    event_created_at: new Date(event.created * 1000).toISOString(),
    status: "processing",
  });
  if (!inserted.error) return { kind: "claimed" as const };
  if (inserted.error.code !== "23505") throw inserted.error;

  const existing = await supabase
    .from("stripe_webhook_events")
    .select("status")
    .eq("id", event.id)
    .maybeSingle();
  if (existing.data?.status === "done") return { kind: "done" as const };
  if (existing.data?.status === "processing")
    return { kind: "processing" as const };

  const retried = await supabase
    .from("stripe_webhook_events")
    .update({
      status: "processing",
      processing_started_at: new Date().toISOString(),
      failed_at: null,
      error_message: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", event.id);
  if (retried.error) throw retried.error;
  return { kind: "claimed" as const };
}

async function markWebhookEvent(
  eventId: string,
  patch: {
    status: "done" | "error";
    processed_at?: string;
    failed_at?: string;
    error_message?: string;
  },
) {
  const supabase = createSupabaseServiceClient();
  const { error } = await supabase
    .from("stripe_webhook_events")
    .update({ ...patch, updated_at: new Date().toISOString() })
    .eq("id", eventId);
  if (error) throw error;
}

export async function POST(req: NextRequest) {
  if (!isStripeTestBillingEnabled())
    return NextResponse.json(
      { error: STRIPE_DISABLED_MESSAGE },
      { status: 503 },
    );
  const stripe = getStripe();
  const body = await req.text();
  const signature = req.headers.get("stripe-signature") as string;

  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(
      body,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err: any) {
    // Never log the raw payload here: it's attacker-controlled on an
    // unverified request and may carry customer/payment data (P1-04 in
    // docs/RELATORIO_AUDITORIA_COMPLETA_2026-09-04.md).
    const errorMsg = `Webhook signature verification failed: ${err.message}`;
    console.error(errorMsg);
    await logSystemError("webhook", errorMsg, {
      bodyLength: body.length,
    });
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  if (event.livemode)
    return NextResponse.json(
      { error: "Live billing is disabled" },
      { status: 403 },
    );

  const eventId = event.id;

  try {
    const claim = await claimWebhookEvent(event);
    if (claim.kind === "done") {
      return NextResponse.json({ received: true, status: "already_done" });
    }
    if (claim.kind === "processing") {
      return NextResponse.json({
        received: true,
        status: "processing_concurrently",
      });
    }
  } catch (err: any) {
    console.error("Idempotency lock error", err);
    return NextResponse.json({ error: "Lock error" }, { status: 500 });
  }

  const session = event.data.object as
    | Stripe.Checkout.Session
    | Stripe.Subscription
    | Stripe.Invoice;

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const checkoutSession = session as Stripe.Checkout.Session;
        const uid = checkoutSession.metadata?.uid;
        const courseId = checkoutSession.metadata?.courseId;
        const isSubscription = checkoutSession.mode === "subscription";
        const checkoutPaymentStatus = checkoutSession.payment_status;
        const subscriptionId =
          typeof checkoutSession.subscription === "string"
            ? checkoutSession.subscription
            : null;

        if (uid && courseId && subscriptionId) {
          await writeEnrollmentMirror({
            uid,
            courseId,
            enrollmentDoc: {
              subscriptionId,
              paymentMethod: "subscription",
            },
          });
        }

        if (
          uid &&
          courseId &&
          !isSubscription &&
          checkoutPaymentStatus === "paid"
        ) {
          await activateEnrollmentFromStripe({
            uid,
            courseId,
            sessionId: checkoutSession.id,
            isSubscription,
            paymentStatus: "paid",
          });
        } else if (uid && courseId) {
          await logAudit({
            actor: { uid: "system", role: "webhook" },
            action: "billing.activation_deferred",
            target: {
              collection: "enrollments",
              id: `${uid}_${courseId}`,
              summary: "Activation deferred until confirmed payment event",
            },
            metadata: {
              eventType: event.type,
              isSubscription,
              checkoutPaymentStatus: checkoutPaymentStatus || "unknown",
              subscriptionId: subscriptionId || null,
            },
          });
        }
        break;
      }

      case "invoice.paid": {
        const invoice = session as Stripe.Invoice;
        const subscriptionId = (invoice as any).subscription as string;
        const enrollment = await findEnrollmentBySubscription(subscriptionId);

        if (enrollment?.user_id) {
          await activateEnrollmentFromStripe({
            uid: enrollment.user_id,
            courseId: enrollment.course_id,
            sessionId: subscriptionId,
            isSubscription: true,
            paymentStatus: "paid",
          });
        }
        break;
      }

      case "invoice.payment_failed": {
        const invoice = session as Stripe.Invoice;
        const subscriptionId = (invoice as any).subscription as string;
        const enrollment = await findEnrollmentBySubscription(subscriptionId);

        if (enrollment?.user_id) {
          const currentApproval = "approved";
          const currentStripeStatus = "past_due";
          const finalStatus = computeAccessStatus(
            "failed",
            currentApproval,
            currentStripeStatus,
          );

          await writeEnrollmentMirror({
            uid: enrollment.user_id,
            courseId: enrollment.course_id,
            enrollmentDoc: {
              status: finalStatus,
              paymentStatus: "failed",
            },
          });
        }
        break;
      }

      case "customer.subscription.updated": {
        const subscription = session as Stripe.Subscription;
        const subscriptionId = subscription.id;
        const stripeStatus = subscription.status as StripeSubscriptionStatus;
        const enrollment = await findEnrollmentBySubscription(subscriptionId);

        if (enrollment?.user_id) {
          const currentPayment = enrollment.payment_status || "pending";
          const currentApproval = "approved";
          const finalStatus = computeAccessStatus(
            currentPayment,
            currentApproval,
            stripeStatus,
          );

          const updateData: {
            status: AccessStatus;
            subscriptionId: string;
            accessUntil?: Date | null;
          } = {
            status: finalStatus,
            subscriptionId,
            accessUntil:
              typeof (subscription as any).current_period_end === "number"
                ? new Date((subscription as any).current_period_end * 1000)
                : null,
          };

          await writeEnrollmentMirror({
            uid: enrollment.user_id,
            courseId: enrollment.course_id,
            enrollmentDoc: updateData,
          });
        }
        break;
      }

      case "customer.subscription.deleted": {
        const subscription = session as Stripe.Subscription;
        const subscriptionId = subscription.id;
        const enrollment = await findEnrollmentBySubscription(subscriptionId);

        if (enrollment?.user_id) {
          const currentPayment = enrollment.payment_status || "pending";
          const currentApproval = "approved";
          const finalStatus = computeAccessStatus(
            currentPayment,
            currentApproval,
            "canceled",
          );

          await writeEnrollmentMirror({
            uid: enrollment.user_id,
            courseId: enrollment.course_id,
            enrollmentDoc: {
              status: finalStatus,
              subscriptionId,
            },
          });

          await logAudit({
            actor: { uid: "system", role: "webhook" },
            action: "billing.subscription_canceled",
            target: {
              collection: "enrollments",
              id: `${enrollment.user_id}_${enrollment.course_id}`,
              summary: `Subscription ${subscriptionId} canceled. Access Revoked.`,
            },
            metadata: { subscriptionId },
            diff: { after: { status: finalStatus } },
          });
        }
        break;
      }
    }

    await markWebhookEvent(eventId, {
      status: "done",
      processed_at: new Date().toISOString(),
    });

    return NextResponse.json({ received: true });
  } catch (error: any) {
    const errorMsg = `Webhook handler failed: ${error.message}`;
    console.error(errorMsg);
    await logSystemError(
      "webhook",
      errorMsg,
      { eventId: event.id, type: event.type },
      "critical",
    );

    await markWebhookEvent(eventId, {
      status: "error",
      failed_at: new Date().toISOString(),
      error_message: error.message,
    });

    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
