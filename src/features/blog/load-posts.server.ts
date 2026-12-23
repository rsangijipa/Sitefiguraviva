import "server-only";
import { cache } from "react";
import { listPublishedContent } from "@/features/content/infrastructure/supabaseContentRepository";
import { sanitizeEditorialHtml } from "@/lib/editorial-html.server";
import { byNewest } from "./blog-archive";
import { toDiaryBlock, type DiaryBlock } from "./diary-blocks";
import { blockToHtml } from "./post-html";

const loadRows = cache(() => listPublishedContent("posts"));

/** Endereços antigos de materiais da biblioteca, que hoje têm página própria. */
export async function isLibraryItem(key: string): Promise<boolean> {
  const rows = await loadRows();
  return rows.some(
    (row) => row.type === "library" && (row.id === key || row.slug === key),
  );
}

/** Postagens publicadas do blog, da mais nova para a mais antiga. */
export const loadBlogPosts = cache(async (): Promise<DiaryBlock[]> => {
  const rows = await loadRows();
  return rows
    .filter((row) => row.type !== "library")
    .map((row) => toDiaryBlock(row))
    .sort(byNewest);
});

export const safePostHtml = (post: DiaryBlock) =>
  sanitizeEditorialHtml(blockToHtml(post));
