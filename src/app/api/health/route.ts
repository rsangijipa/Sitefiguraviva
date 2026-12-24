import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/**
 * Liveness probe for the Supabase server client. This endpoint is public
 * (used by uptime/monitoring), so it must never leak project IDs or SDK
 * error messages/codes to an unauthenticated caller. Details go to the
 * server log only; the response is a bare boolean.
 *
 * `/api/health/supabase` is the named alias. `/api/health/firebase-admin`
 * remains a backwards-compatible alias for monitors still configured
 * against that URL.
 */
export async function GET() {
  try {
    const { error } = await createSupabaseServiceClient()
      .from("public_pages")
      .select("key")
      .limit(1);
    if (error) throw error;
    return NextResponse.json({ ok: true }, { status: 200 });
  } catch (error: any) {
    console.error(
      "[HEALTH CHECK] Supabase server client error:",
      error?.message,
    );
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
