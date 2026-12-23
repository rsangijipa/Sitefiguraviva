"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/server";
import { createSupabaseServiceClient } from "@/infrastructure/supabase/server";
import {
  getPublicPage,
  patchPublicConfig,
  upsertPublicPage,
} from "@/features/public-site/infrastructure/supabasePublicPagesRepository.server";
import { DEFAULT_FOUNDER } from "@/lib/siteSettings";

const profileSchema = z.object({
  name: z.string().trim().min(2, "Informe o nome.").max(120),
  phone: z
    .string()
    .trim()
    .max(30)
    .regex(/^[\d\s()+-]*$/, "Telefone inválido."),
  photo: z
    .string()
    .trim()
    .max(2000)
    .refine(
      (value) =>
        !value || /^https:\/\//i.test(value) || /^\/(?!\/)/.test(value),
      "Endereço de foto inválido.",
    ),
  useAsWhatsapp: z.boolean().default(false),
  useAsFounderName: z.boolean().default(false),
});

/** DDI + DDD + número, como o link do WhatsApp exige. */
function whatsappDigits(phone: string) {
  const digits = phone.replace(/\D/g, "");
  const full =
    digits.length === 10 || digits.length === 11 ? `55${digits}` : digits;
  return /^\d{12,15}$/.test(full) ? full : null;
}

/** Sempre o perfil de quem está logado: o id nunca vem do navegador. */
export async function getMyProfile() {
  const actor = await requireAdmin();
  const { data, error } = await createSupabaseServiceClient()
    .from("profiles")
    .select("display_name,phone_number,photo_url,email")
    .eq("id", actor.uid)
    .single();
  if (error) throw error;
  return {
    name: data.display_name ?? "",
    phone: data.phone_number ?? "",
    photo: data.photo_url ?? "",
    email: data.email,
  };
}

export async function updateMyProfile(input: unknown) {
  try {
    const actor = await requireAdmin();
    const values = profileSchema.parse(input);
    const whatsapp = values.useAsWhatsapp ? whatsappDigits(values.phone) : null;
    if (values.useAsWhatsapp && values.phone && !whatsapp)
      return {
        success: false as const,
        error: "Informe o telefone com DDD para usar no site.",
      };
    const { error } = await createSupabaseServiceClient()
      .from("profiles")
      .update({
        display_name: values.name,
        phone_number: values.phone || null,
        photo_url: values.photo || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", actor.uid);
    if (error) throw error;
    const updatedBy = actor.email ?? "admin";
    if (whatsapp)
      await patchPublicConfig({ whatsappNumber: whatsapp, updatedBy });
    if (values.useAsFounderName) {
      const founder = await getPublicPage("founder", DEFAULT_FOUNDER);
      await upsertPublicPage("founder", {
        ...founder,
        name: values.name,
        updatedBy,
      });
    }
    revalidatePath("/", "layout");
    return { success: true as const };
  } catch (error) {
    return {
      success: false as const,
      error:
        error instanceof z.ZodError
          ? error.issues[0]?.message
          : "Não foi possível salvar o perfil. Tente novamente.",
    };
  }
}
