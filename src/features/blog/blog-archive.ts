import type { DiaryBlock } from "./diary-blocks";

const TIME_ZONE = "America/Sao_Paulo";
export const POSTS_PER_PAGE = 5;

const time = (value: string | null) => {
  const parsed = value ? Date.parse(value) : NaN;
  return Number.isNaN(parsed) ? 0 : parsed;
};

/** Mais recentes primeiro, como em um blog. */
export const byNewest = (a: DiaryBlock, b: DiaryBlock) =>
  time(b.date) - time(a.date);

/** Dia civil no Brasil: "2026-12-22". */
export function postDay(value: string | null): string | null {
  if (!time(value)) return null;
  return new Date(value!).toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

export function formatPostDate(value: string | null): string | null {
  if (!time(value)) return null;
  return new Date(value!).toLocaleDateString("pt-BR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: TIME_ZONE,
  });
}

export function monthLabel(month: string): string {
  return new Date(`${month}-15T12:00:00Z`).toLocaleDateString("pt-BR", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function listMonths(posts: DiaryBlock[]) {
  const counts = new Map<string, number>();
  for (const post of posts) {
    const month = postDay(post.date)?.slice(0, 7);
    if (month) counts.set(month, (counts.get(month) ?? 0) + 1);
  }
  return [...counts]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, count]) => ({ month, label: monthLabel(month), count }));
}

export function listTags(posts: DiaryBlock[]) {
  const counts = new Map<string, number>();
  for (const post of posts)
    for (const tag of new Set(post.tags))
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b, "pt-BR"))
    .map(([tag, count]) => ({ tag, count }));
}

export function selectPosts(
  posts: DiaryBlock[],
  filter: { tag?: string; month?: string; page?: string },
) {
  const matching = posts.filter(
    (post) =>
      (!filter.tag || post.tags.includes(filter.tag)) &&
      (!filter.month || postDay(post.date)?.startsWith(`${filter.month}-`)),
  );
  const pages = Math.max(1, Math.ceil(matching.length / POSTS_PER_PAGE));
  const requested = /^\d{1,6}$/.test(filter.page ?? "")
    ? Number(filter.page)
    : 1;
  const page = Math.min(Math.max(requested, 1), pages);
  return {
    page,
    pages,
    posts: matching.slice((page - 1) * POSTS_PER_PAGE, page * POSTS_PER_PAGE),
  };
}
