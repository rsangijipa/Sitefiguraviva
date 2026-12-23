"use server";

import { headers } from "next/headers";
import { z } from "zod";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import {
  getClientIdentifier,
  rateLimit,
  RateLimitPresets,
} from "@/lib/rateLimit";
import { toWhatsAppNumber } from "@/lib/whatsapp";

const optional = (max: number) =>
  z.string().trim().max(max, "Texto longo demais.").default("");

const signupSchema = z.object({
  courseId: z.string().trim().min(1).max(200),
  fullName: z
    .string()
    .trim()
    .min(3, "Informe seu nome completo.")
    .max(200, "Nome longo demais."),
  phone: z
    .string()
    .max(40)
    .refine((value) => toWhatsAppNumber(value) !== null, {
      message: "Informe o WhatsApp com DDD, por exemplo (69) 99999-8888.",
    }),
  email: z.union([
    z.literal(""),
    z.string().trim().max(254).email("Confira o e-mail digitado."),
  ]),
  profession: optional(200),
  city: optional(200),
  message: optional(2000),
  consent: z.literal(true, {
    error: "Para enviar, autorize o uso dos seus dados para a inscrição.",
  }),
  // Campo invisível: só robôs preenchem.
  website: z.string().max(500).optional(),
});

export type PublicSignupInput = z.input<typeof signupSchema>;
export type PublicSignupField = keyof PublicSignupInput;
export interface PublicSignupResult {
  success: boolean;
  error?: string;
  fields?: Partial<Record<PublicSignupField, string>>;
}

const UNAVAILABLE =
  "Não foi possível enviar agora. Tente de novo em instantes ou fale conosco pelo WhatsApp.";

export async function submitPublicSignup(
  input: PublicSignupInput,
): Promise<PublicSignupResult> {
  const parsed = signupSchema.safeParse(input);
  if (!parsed.success) {
    const fields: Partial<Record<PublicSignupField, string>> = {};
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as PublicSignupField | undefined;
      if (field && !fields[field]) fields[field] = issue.message;
    }
    return { success: false, error: "Confira os campos destacados.", fields };
  }
  const data = parsed.data;
  if (data.website) return { success: true };

  try {
    const client = getClientIdentifier({ headers: await headers() });
    const limit = await rateLimit(
      client,
      "public_signup",
      RateLimitPresets.PUBLIC_SIGNUP,
    );
    if (!limit.allowed)
      return {
        success: false,
        error:
          "Muitos envios em sequência. Aguarde alguns minutos e tente de novo.",
      };

    const { error } = await createSupabaseServiceClient().rpc(
      "submit_course_signup",
      {
        p_course: data.courseId,
        p_name: data.fullName.replace(/\s+/g, " "),
        p_phone: `+${toWhatsAppNumber(data.phone)}`,
        p_email: data.email.toLowerCase(),
        p_profession: data.profession,
        p_city: data.city,
        p_message: data.message,
      },
    );
    if (error?.message === "Enrollment closed")
      return {
        success: false,
        error: "As inscrições deste curso foram encerradas.",
      };
    if (error) throw new Error(error.code || "signup_failed");
    return { success: true };
  } catch (error) {
    // Sem dados pessoais no registro.
    console.error(
      "[publicSignup] failed",
      error instanceof Error ? error.message : "unknown",
    );
    return { success: false, error: UNAVAILABLE };
  }
}
