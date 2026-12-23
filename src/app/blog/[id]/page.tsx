import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import PublicSiteFrame from "@/features/public-site/components/PublicSiteFrame";
import { publicContentPath } from "@/lib/public-site-url";
import { BlogPostArticle } from "@/features/blog/BlogPostArticle";
import { ClassicBlogFrame } from "@/features/blog/ClassicBlogFrame";
import { getDiarySettings } from "@/features/blog/diary-settings.server";
import {
  isLibraryItem,
  loadBlogPosts,
  safePostHtml,
} from "@/features/blog/load-posts.server";
import styles from "@/features/blog/classic-blog.module.css";

type Props = { params: Promise<{ id: string }> };

async function findPost(params: Props["params"]) {
  const { id: raw } = await params;
  const id = decodeURIComponent(raw);
  const posts = await loadBlogPosts();
  const index = posts.findIndex((post) => post.id === id || post.slug === id);
  return { id, posts, index, post: posts[index] };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { post } = await findPost(params);
  if (!post)
    return {
      title: "Postagem não encontrada",
      robots: { index: false, follow: false },
    };
  const url = publicContentPath("blog", post);
  const description = post.excerpt || "Diário visual do Instituto Figura Viva";
  const images = [post.imageUrl || "/opengraph-image"];
  return {
    title: post.title,
    description,
    alternates: { canonical: url },
    openGraph: { url, title: post.title, description, type: "article", images },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const [{ id, posts, index, post }, settings] = await Promise.all([
    findPost(params),
    getDiarySettings(),
  ]);
  if (!post) {
    if (await isLibraryItem(id)) redirect("/public-library");
    notFound();
  }
  const newer = posts[index - 1];
  const older = posts[index + 1];
  return (
    <PublicSiteFrame>
      <ClassicBlogFrame posts={posts} settings={settings} heading="p">
        <BlogPostArticle
          heading="h1"
          title={post.title}
          date={post.date}
          author={post.author}
          tags={post.tags}
          safeHtml={safePostHtml(post)}
          href={publicContentPath("blog", post)}
        />
        <nav className={styles.pager} aria-label="Outras postagens">
          <span>
            {newer && (
              <Link href={publicContentPath("blog", newer)}>
                ← {newer.title}
              </Link>
            )}
          </span>
          <Link href="/blog">Página inicial do blog</Link>
          <span>
            {older && (
              <Link href={publicContentPath("blog", older)}>
                {older.title} →
              </Link>
            )}
          </span>
        </nav>
      </ClassicBlogFrame>
    </PublicSiteFrame>
  );
}
