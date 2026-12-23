import type { Metadata } from "next";
import Link from "next/link";
import PublicSiteFrame from "@/features/public-site/components/PublicSiteFrame";
import { publicContentPath } from "@/lib/public-site-url";
import { monthLabel, selectPosts } from "@/features/blog/blog-archive";
import { BlogPostArticle } from "@/features/blog/BlogPostArticle";
import { ClassicBlogFrame } from "@/features/blog/ClassicBlogFrame";
import type { DiaryBlock } from "@/features/blog/diary-blocks";
import { getDiarySettings } from "@/features/blog/diary-settings.server";
import { loadBlogPosts, safePostHtml } from "@/features/blog/load-posts.server";
import styles from "@/features/blog/classic-blog.module.css";

export const metadata: Metadata = {
  title: "Diário visual",
  description:
    "Reflexões em movimento: textos, fotografias e vídeos do Instituto Figura Viva sobre Gestalt-terapia e a arte de viver.",
  alternates: {
    canonical: "/blog",
  },
};

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const read = (key: string) => {
    const value = params[key];
    return typeof value === "string" && value ? value : undefined;
  };
  const tag = read("marcador");
  const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(read("mes") ?? "")
    ? read("mes")
    : undefined;

  const [loaded, settings] = await Promise.all([
    loadBlogPosts().catch((error: unknown) => {
      console.error("Error fetching posts:", error);
      return null;
    }),
    getDiarySettings(),
  ]);
  const all: DiaryBlock[] = loaded ?? [];
  const { posts, page, pages } = selectPosts(all, {
    tag,
    month,
    page: read("pagina"),
  });
  const pageHref = (target: number) => {
    const query = new URLSearchParams();
    if (tag) query.set("marcador", tag);
    if (month) query.set("mes", month);
    if (target > 1) query.set("pagina", String(target));
    return query.size ? `/blog?${query}` : "/blog";
  };

  return (
    <PublicSiteFrame>
      <ClassicBlogFrame posts={all} settings={settings}>
        {(tag || month) && (
          <p className={styles.notice}>
            Mostrando postagens{" "}
            {tag ? `com o marcador “${tag}”` : `de ${monthLabel(month!)}`}.{" "}
            <Link href="/blog">Ver todas</Link>
          </p>
        )}
        {posts.length === 0 ? (
          <p className={styles.empty}>
            {!loaded
              ? "Não foi possível carregar as postagens agora. Tente novamente em instantes."
              : tag || month
                ? "Nenhuma postagem encontrada aqui."
                : "O diário ainda não tem postagens. Volte em breve."}
          </p>
        ) : (
          posts.map((post) => (
            <BlogPostArticle
              key={post.id}
              title={post.title}
              date={post.date}
              author={post.author}
              tags={post.tags}
              safeHtml={safePostHtml(post)}
              href={publicContentPath("blog", post)}
            />
          ))
        )}
        {pages > 1 && (
          <nav className={styles.pager} aria-label="Páginas do blog">
            <span>
              {page > 1 && (
                <Link href={pageHref(page - 1)}>← Postagens mais recentes</Link>
              )}
            </span>
            <span>
              {page < pages && (
                <Link href={pageHref(page + 1)}>Postagens mais antigas →</Link>
              )}
            </span>
          </nav>
        )}
      </ClassicBlogFrame>
    </PublicSiteFrame>
  );
}
