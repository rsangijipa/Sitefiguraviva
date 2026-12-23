"use client";

import type { MouseEvent } from "react";
import { getYouTubeVideoId } from "@/lib/course-content/media";
import { VIDEO_CLASS } from "./post-html";
import styles from "./classic-blog.module.css";

/**
 * Corpo da postagem. Recebe HTML já sanitizado. O player do YouTube só é
 * carregado quando a pessoa toca na miniatura do vídeo.
 */
export function PostBody({ safeHtml }: { safeHtml: string }) {
  const play = (event: MouseEvent<HTMLDivElement>) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    const link = (event.target as Element).closest<HTMLAnchorElement>(
      `figure.${VIDEO_CLASS} a`,
    );
    const videoId = getYouTubeVideoId(link?.href);
    if (!link || !videoId) return;
    event.preventDefault();
    const player = document.createElement("iframe");
    player.src = `https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`;
    player.title = "Vídeo do YouTube";
    player.allow = "autoplay; encrypted-media; picture-in-picture";
    player.allowFullscreen = true;
    link.replaceWith(player);
  };
  return (
    <div
      className={styles.body}
      onClick={play}
      dangerouslySetInnerHTML={{ __html: safeHtml }}
    />
  );
}
