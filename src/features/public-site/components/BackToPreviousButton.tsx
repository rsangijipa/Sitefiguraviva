"use client";

import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

interface BackToPreviousButtonProps {
  fallbackHref?: string;
  label?: string;
}

/** Volta para a página anterior do histórico ou segue para um destino seguro. */
export default function BackToPreviousButton({
  fallbackHref = "/recursos",
  label = "Voltar para a página anterior",
}: BackToPreviousButtonProps) {
  const router = useRouter();

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push(fallbackHref);
  };

  return (
    <button
      type="button"
      onClick={handleBack}
      className="inline-flex min-h-11 items-center gap-2 rounded-full border border-primary/25 bg-paper/90 px-5 py-2.5 text-xs font-bold uppercase tracking-widest text-primary transition-colors hover:border-primary hover:bg-areia focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <ArrowLeft size={15} aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}
