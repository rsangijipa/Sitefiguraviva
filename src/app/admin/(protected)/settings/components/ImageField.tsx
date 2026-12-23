"use client";

import { useState, type ChangeEvent } from "react";
import { useToast } from "@/context/ToastContext";
import { uploadFiles } from "@/services/uploadService";

/** Prévia e troca de uma imagem. O envio só vale depois de salvar. */
export default function ImageField({
  label,
  value,
  fallback = "",
  onChange,
}: {
  label: string;
  value: string;
  fallback?: string;
  onChange: (url: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const { addToast } = useToast();
  const upload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const [url] = await uploadFiles([file], "site");
      onChange(url);
      addToast("Imagem enviada. Salve para publicar.", "success");
    } catch (error) {
      addToast(
        error instanceof Error ? error.message : "Erro ao enviar a imagem.",
        "error",
      );
    } finally {
      setUploading(false);
      input.value = "";
    }
  };
  return (
    <div className="space-y-2 rounded-xl border border-stone-200 p-4">
      <p className="text-sm font-semibold text-primary">{label}</p>
      <div className="flex aspect-video items-center justify-center overflow-hidden rounded-lg bg-stone-100">
        {value ? (
          <img src={value} alt="" className="h-full w-full object-cover" />
        ) : (
          <span className="text-sm text-stone-500">Sem imagem</span>
        )}
      </div>
      <label className="block text-sm text-stone-700">
        <span className="sr-only">Trocar {label}</span>
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={uploading}
          onChange={upload}
          className="w-full text-sm"
        />
      </label>
      {uploading && <p role="status">Enviando…</p>}
      {value !== fallback && (
        <button
          type="button"
          onClick={() => onChange(fallback)}
          className="min-h-11 text-sm font-semibold text-primary underline"
        >
          {fallback ? "Voltar à imagem original" : "Remover imagem"}
        </button>
      )}
    </div>
  );
}
