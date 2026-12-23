import Link from "next/link";
import { formatPostDate } from "./blog-archive";
import { PostBody } from "./PostBody";
import styles from "./classic-blog.module.css";

/** Uma postagem do blog; o site e a pré-visualização do painel usam a mesma. */
export function BlogPostArticle({
  title,
  date,
  author,
  tags,
  safeHtml,
  href,
  heading: Heading = "h2",
}: {
  title: string;
  date: string | null;
  author: string | null;
  tags: string[];
  safeHtml: string;
  /** Endereço da postagem; sem ele (pré-visualização) nada vira link. */
  href?: string;
  heading?: "h1" | "h2";
}) {
  const day = formatPostDate(date);
  return (
    <article className={styles.post}>
      {day && <p className={styles.date}>{day}</p>}
      <Heading className={styles.title}>
        {href && Heading === "h2" ? <Link href={href}>{title}</Link> : title}
      </Heading>
      <PostBody safeHtml={safeHtml} />
      <footer className={styles.meta}>
        <p>
          Postado por <strong>{author || "Instituto Figura Viva"}</strong>
        </p>
        {tags.length > 0 && (
          <p>
            Marcadores:{" "}
            {tags.map((tag, index) => (
              <span key={tag}>
                {index > 0 && ", "}
                {href ? (
                  <Link href={`/blog?marcador=${encodeURIComponent(tag)}`}>
                    {tag}
                  </Link>
                ) : (
                  tag
                )}
              </span>
            ))}
          </p>
        )}
      </footer>
    </article>
  );
}
