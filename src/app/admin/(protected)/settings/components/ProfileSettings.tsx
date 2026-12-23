"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getMyProfile, updateMyProfile } from "@/app/actions/admin/profile";
import { useToast } from "@/context/ToastContext";
import { useAuth } from "@/context/AuthContext";
import ImageField from "./ImageField";

type Profile = { name: string; phone: string; photo: string; email: string };

export default function ProfileSettings({
  onSynced,
}: {
  /** Recarrega as abas que mostram o telefone e o nome publicados. */
  onSynced?: () => void;
}) {
  const { updateProfile } = useAuth();
  const [useAsWhatsapp, setUseAsWhatsapp] = useState(true);
  // Sem escolha, só um nome completo vai para o site (evita publicar um login).
  const [nameChoice, setNameChoice] = useState<boolean | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [failed, setFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const { addToast } = useToast();
  useEffect(() => {
    getMyProfile()
      .then(setProfile)
      .catch(() => setFailed(true));
  }, []);
  if (failed) return <p role="alert">Não foi possível carregar o perfil.</p>;
  if (!profile) return <p role="status">Carregando perfil…</p>;
  const set = (key: keyof Profile, value: string) =>
    setProfile((current) => current && { ...current, [key]: value });
  const save = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    const useAsFounderName = nameChoice ?? profile.name.trim().includes(" ");
    const result = await updateMyProfile({
      ...profile,
      useAsWhatsapp,
      useAsFounderName,
    }).catch(() => ({
      success: false as const,
      error: "Confira sua conexão e tente novamente.",
    }));
    if (result.success) {
      // Atualiza a barra superior sem precisar recarregar.
      await updateProfile({
        displayName: profile.name.trim(),
        photoURL: profile.photo,
      }).catch(() => {});
      onSynced?.();
    }
    addToast(
      result.success ? "Perfil salvo." : (result.error ?? "Erro ao salvar."),
      result.success ? "success" : "error",
    );
    setSaving(false);
  };
  return (
    <form
      onSubmit={save}
      className="max-w-md space-y-4 rounded-2xl border border-stone-200 bg-white p-5"
    >
      <ImageField
        label="Foto"
        value={profile.photo}
        onChange={(url) => set("photo", url)}
      />
      <label className="block text-sm font-semibold text-primary">
        Nome
        <input
          required
          value={profile.name}
          onChange={(e) => set("name", e.target.value)}
          className="mt-2 w-full rounded-lg border border-stone-200 p-3 font-normal"
        />
      </label>
      <label className="block text-sm font-semibold text-primary">
        Telefone
        <input
          type="tel"
          value={profile.phone}
          onChange={(e) => set("phone", e.target.value)}
          className="mt-2 w-full rounded-lg border border-stone-200 p-3 font-normal"
        />
      </label>
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={useAsWhatsapp}
          onChange={(e) => setUseAsWhatsapp(e.target.checked)}
          className="mt-1 h-5 w-5"
        />
        Usar este telefone como WhatsApp do site (botões e rodapé)
      </label>
      <label className="flex items-start gap-3 text-sm text-stone-700">
        <input
          type="checkbox"
          checked={nameChoice ?? profile.name.trim().includes(" ")}
          onChange={(e) => setNameChoice(e.target.checked)}
          className="mt-1 h-5 w-5"
        />
        Usar este nome como nome da fundadora no site
      </label>
      <p className="text-sm text-stone-600">
        E-mail de acesso: {profile.email}
      </p>
      <button
        type="submit"
        disabled={saving}
        className="min-h-12 rounded-lg bg-primary px-6 text-sm font-semibold text-white"
      >
        {saving ? "Salvando…" : "Salvar perfil"}
      </button>
    </form>
  );
}
