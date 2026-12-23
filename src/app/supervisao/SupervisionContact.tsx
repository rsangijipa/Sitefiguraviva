"use client";

import { MessageCircle } from "lucide-react";
import { usePublicContact } from "@/features/public-site/components/PublicContactProvider";
import { whatsAppUrl } from "@/lib/whatsapp";

export default function SupervisionContact() {
  const { whatsappNumber } = usePublicContact();
  const href = whatsAppUrl(
    whatsappNumber,
    "Olá! Gostaria de saber mais sobre a supervisão clínica do Instituto Figura Viva.",
  );
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex min-h-12 items-center justify-center gap-2 rounded-md bg-primary px-6 text-sm font-bold text-white hover:bg-primary-dark"
    >
      <MessageCircle size={18} aria-hidden="true" /> Conversar sobre supervisão
    </a>
  );
}
