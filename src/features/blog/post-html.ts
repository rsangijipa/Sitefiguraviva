import type { DiaryBlock } from "./diary-blocks";

/**
 * HTML das postagens do blog. Um vídeo é guardado como miniatura com link para
 * o YouTube: onde não houver player (e-mail, janela da página inicial), o link
 * continua funcionando.
 */
export const VIDEO_CLASS = "fv-video";
export const PHOTO_CLASS = "fv-foto";
export const PHOTO_SIZES = ["pequena", "media", "grande"] as const;
export type PhotoSize = (typeof PHOTO_SIZES)[number];

export function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export const videoFigure = (youtubeId: string) =>
  `<figure class="${VIDEO_CLASS}"><a href="https://www.youtube.com/watch?v=${youtubeId}"><img src="https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg" alt="Assistir ao vídeo no YouTube"></a></figure>`;

export const photoFigure = (
  url: string,
  alt = "",
  size: PhotoSize = "grande",
) =>
  `<figure class="${PHOTO_CLASS} ${PHOTO_CLASS}-${size}"><img src="${escapeHtml(url)}" alt="${escapeHtml(alt)}"></figure>`;

export function plainText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&nbsp;", " ")
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&amp;", "&")
    .replace(/\s+/g, " ")
    .trim();
}

/** Resumo automático, cortado entre palavras. */
export function summarize(html: string, max = 220): string {
  const text = plainText(html);
  if (text.length <= max) return text;
  return `${text.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

export const hasContent = (html: string) =>
  plainText(html).length > 0 || /<img\s/i.test(html);

/** Primeira foto (ou miniatura de vídeo): vira a capa na página inicial. */
export function firstImage(html: string): string {
  const src = /<img\s[^>]*?src="([^"]+)"/i.exec(html)?.[1] ?? "";
  return src.replaceAll("&amp;", "&");
}

const paragraph = (value: string | null) =>
  value ? `<p>${escapeHtml(value)}</p>` : "";

/** Junta os formatos antigos (foto, vídeo, frase) em um único texto corrido. */
export function blockToHtml(block: DiaryBlock): string {
  const photo = block.imageUrl ? photoFigure(block.imageUrl, block.title) : "";
  switch (block.kind) {
    case "quote":
      return `${photo}<blockquote>${block.content || escapeHtml(block.title)}</blockquote>${paragraph(block.quoteAuthor && `— ${block.quoteAuthor}`)}`;
    case "video":
      return `${videoFigure(block.youtubeId!)}${paragraph(block.excerpt)}${block.content}`;
    case "photo":
      return `${photo}${paragraph(block.excerpt)}${block.content}`;
    default: {
      // A capa pode já estar no meio do texto; não repete a mesma foto.
      const cover =
        block.imageUrl && !block.content.includes(escapeHtml(block.imageUrl))
          ? photo
          : "";
      return `${cover}${block.content || paragraph(block.excerpt)}`;
    }
  }
}
