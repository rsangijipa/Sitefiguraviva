import "server-only";
import { DEFAULT_IMAGES, DEFAULT_TEXTS } from "@/lib/page-content";
import { getPublicPage } from "./supabasePublicPagesRepository.server";

/** Campo apagado volta ao padrão; falha de leitura não derruba o site. */
async function read(key: "texts" | "images", fallback: Record<string, string>) {
  try {
    const saved = await getPublicPage<Record<string, unknown>>(key, fallback);
    return Object.fromEntries(
      Object.entries(fallback).map(([name, value]) => {
        const stored = saved[name];
        return [name, typeof stored === "string" && stored ? stored : value];
      }),
    );
  } catch {
    return fallback;
  }
}

export async function getSiteContent() {
  const [texts, images] = await Promise.all([
    read("texts", DEFAULT_TEXTS),
    read("images", DEFAULT_IMAGES),
  ]);
  return { texts, images };
}
