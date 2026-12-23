import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { publicContentPath } from "@/lib/public-site-url";
import { listMonths, listTags } from "./blog-archive";
import {
  resolveDiaryBackground,
  type DiaryBlock,
  type DiarySettings,
} from "./diary-blocks";
import styles from "./classic-blog.module.css";

/** Moldura de blog clássico: cabeçalho, coluna de postagens e barra lateral. */
export function ClassicBlogFrame({
  posts,
  settings,
  children,
  heading: Heading = "h1",
}: {
  /** Todas as postagens, da mais nova para a mais antiga. */
  posts: DiaryBlock[];
  settings: DiarySettings;
  children: ReactNode;
  heading?: "h1" | "p";
}) {
  const background = resolveDiaryBackground(settings.background);
  const veil = background.dark
    ? "rgb(20 26 21 / 0.5)"
    : "rgb(251 247 238 / 0.4)";
  const pageStyle: CSSProperties = {
    backgroundColor: background.color,
    backgroundImage: settings.backgroundImageUrl
      ? `linear-gradient(${veil}, ${veil}), url(${JSON.stringify(settings.backgroundImageUrl)})`
      : background.image,
    backgroundSize: settings.backgroundImageUrl ? "cover" : background.size,
    backgroundPosition: "center",
  };
  const months = listMonths(posts);
  const tags = listTags(posts);
  return (
    <div
      className={styles.page}
      style={pageStyle}
      data-diary-background={background.id}
    >
      <div className={styles.sheet}>
        <header className={styles.header}>
          <Heading className={styles.blogTitle}>
            <Link href="/blog">Reflexões em movimento</Link>
          </Heading>
          <p>
            Diário visual do Instituto Figura Viva: textos, fotografias e vídeos
            sobre a clínica, a formação e a vida.
          </p>
        </header>
        <div className={styles.columns}>
          <div className={styles.main}>{children}</div>
          <aside className={styles.sidebar} aria-label="Sobre o blog">
            <section>
              <h2>Quem escreve</h2>
              <p>
                Um caderno aberto do Instituto Figura Viva, de Gestalt-terapia,
                em Rondônia.
              </p>
              <p>
                <Link href="/instituto">Conheça o Instituto</Link>
              </p>
            </section>
            {posts.length > 0 && (
              <section>
                <h2>Postagens recentes</h2>
                <ul>
                  {posts.slice(0, 5).map((post) => (
                    <li key={post.id}>
                      <Link href={publicContentPath("blog", post)}>
                        {post.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {months.length > 0 && (
              <section>
                <h2>Arquivo do blog</h2>
                <ul>
                  {months.map(({ month, label, count }) => (
                    <li key={month}>
                      <Link href={`/blog?mes=${month}`}>{label}</Link> ({count})
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {tags.length > 0 && (
              <section>
                <h2>Marcadores</h2>
                <ul>
                  {tags.map(({ tag, count }) => (
                    <li key={tag}>
                      <Link href={`/blog?marcador=${encodeURIComponent(tag)}`}>
                        {tag}
                      </Link>{" "}
                      ({count})
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
