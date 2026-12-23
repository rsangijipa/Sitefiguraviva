import {
  PUBLIC_COURSE_COLUMNS,
  PUBLIC_POST_COLUMNS,
  PUBLIC_GALLERY_COLUMNS,
  PUBLIC_TEAM_COLUMNS,
} from "./public-content-columns";
import { createSupabaseBrowserClient } from "@/infrastructure/supabase/client";
import { readEnrollmentUrl } from "@/features/courses/domain/enrollment-url";
import { readCourseAgenda } from "@/features/courses/domain/course-agenda";
import { getCourseMediators } from "@/utils/mediators";
import type { Json, TableRow } from "@/infrastructure/supabase/database.types";
import { normalizeHexColor } from "@/features/public-site/gallery/dominant-color";
import { galleryYearFromLegacy } from "@/features/public-site/gallery/gallery-payload";

export type ContentKind =
  | "courses"
  | "posts"
  | "gallery"
  | "publicGallery"
  | "publicLibrary"
  | "team"
  | "team_members";

export type ContentRecord = {
  id: string;
  title: string;
  isPublished: boolean;
  [key: string]: unknown;
};

type ListContentOptions = {
  publishedOnly?: boolean;
  limit?: number;
  offset?: number;
};

function jsonObject(value: Json): Record<string, unknown> {
  return value && !Array.isArray(value) && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

/** Only editorial strings can cross the public hydration boundary. */
function editorialText(
  source: Record<string, unknown>,
  keys: readonly string[],
) {
  return Object.fromEntries(
    keys.flatMap((key) =>
      typeof source[key] === "string" ? [[key, source[key]]] : [],
    ),
  );
}
function editorialList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}
function publicCourseDetails(source: Record<string, unknown>) {
  const details: Record<string, unknown> = editorialText(source, [
    "intro",
    "location",
    "date",
    "frequency",
    "time",
  ]);
  const agenda = readCourseAgenda(source.agenda);
  if (agenda) details.agenda = agenda;
  const enrollmentUrl = readEnrollmentUrl(source);
  if (enrollmentUrl) details.enrollmentUrl = enrollmentUrl;
  for (const key of ["format", "schedule"]) {
    if (typeof source[key] === "string") details[key] = source[key];
    else if (Array.isArray(source[key]))
      details[key] = editorialList(source[key]);
  }
  if (Array.isArray(source.syllabus))
    details.syllabus = editorialList(source.syllabus);
  return details;
}

export function mapPublicCourse(row: TableRow<"courses">): ContentRecord {
  const legacy = jsonObject(row.legacy_payload);
  const details = jsonObject(row.details);
  const legacyImage =
    typeof legacy.image === "string"
      ? legacy.image
      : typeof legacy.coverImage === "string"
        ? legacy.coverImage
        : null;
  const image =
    row.cover_image_url ??
    row.image_url ??
    row.thumbnail_url ??
    legacyImage ??
    null;
  const legacyImages = Array.isArray(legacy.images)
    ? legacy.images.filter(
        (candidate): candidate is string =>
          typeof candidate === "string" && candidate.length > 0,
      )
    : [];
  const images = [...new Set(image ? [image, ...legacyImages] : legacyImages)];

  return {
    ...editorialText(legacy, [
      "modality",
      "duration",
      "workload",
      "location",
      "link",
    ]),
    id: row.id,
    title: row.title ?? "",
    subtitle: row.subtitle,
    slug: row.slug,
    description: row.description,
    coverImageUrl: row.cover_image_url,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url,
    image,
    coverImage: row.cover_image_url ?? legacyImage ?? image,
    images,
    instructorName: row.instructor_name,
    instructorTitle: row.instructor_title,
    workloadMinutes: row.workload_minutes,
    durationLabel: row.duration_label,
    level: row.level,
    category: row.category,
    isPublished: row.is_published,
    status: row.status,
    enrollmentOpen: row.status === "open",
    contentRevision: row.content_revision,
    billingType: row.billing_type,
    pixPriceCents: row.pix_price_cents ?? null,
    totalPriceCents: row.total_price_cents ?? null,
    installments: row.installment_count ?? null,
    stripePriceId: row.stripe_price_id,
    stripeProductId: row.stripe_product_id,
    tags: row.tags,
    details: publicCourseDetails(details),
    mediators: getCourseMediators(
      row.details,
      legacy,
      row.team,
      (
        row as TableRow<"courses"> & {
          course_mediators?: { mediator: unknown }[];
        }
      ).course_mediators,
    ),
    date:
      typeof details.date === "string"
        ? details.date
        : typeof legacy.date === "string"
          ? legacy.date
          : row.duration_label,
    frequency:
      typeof details.frequency === "string"
        ? details.frequency
        : typeof legacy.frequency === "string"
          ? legacy.frequency
          : null,
    syllabus: Array.isArray(details.syllabus)
      ? editorialList(details.syllabus)
      : Array.isArray(legacy.syllabus)
        ? editorialList(legacy.syllabus)
        : [],
    stats: row.stats,
    communityEnabled: row.community_enabled,
    certificateRules: row.certificate_rules,
    createdAt: row.created_at,
    created_at: row.created_at,
    updatedAt: row.updated_at,
    updated_at: row.updated_at,
  };
}

export function mapPublicPost(row: TableRow<"posts">): ContentRecord {
  const legacy = jsonObject(row.legacy_payload);
  return {
    ...editorialText(legacy, [
      "author",
      "authorImage",
      "date",
      "readingTime",
      "category",
    ]),
    id: row.id,
    title: row.title,
    slug: row.slug,
    subtitle: row.subtitle,
    excerpt: row.excerpt,
    content: row.content,
    type: row.type,
    image: row.image_url,
    imageUrl: row.image_url,
    externalUrl: row.external_url,
    pdfUrl: row.pdf_url,
    tags: row.tags,
    // Campos do diário visual (/blog), guardados em legacy_payload.
    post_format:
      typeof legacy.post_format === "string" ? legacy.post_format : null,
    youtube_url:
      typeof legacy.youtube_url === "string" ? legacy.youtube_url : null,
    quote_author:
      typeof legacy.quote_author === "string" ? legacy.quote_author : null,
    card_size: typeof legacy.card_size === "string" ? legacy.card_size : null,
    tone: typeof legacy.tone === "string" ? legacy.tone : null,
    isPublished: row.is_published,
    publishedAt: row.published_at,
    createdAt: row.created_at,
    created_at: row.created_at,
    updatedAt: row.updated_at,
    updated_at: row.updated_at,
  };
}

function mapGalleryItem(row: TableRow<"gallery_items">): ContentRecord {
  const legacy = jsonObject(row.legacy_payload);
  const year = galleryYearFromLegacy(legacy);

  return {
    id: row.id,
    src: row.image_url,
    url: row.image_url,
    title: row.title,
    caption: row.caption,
    tags: row.tags,
    width: row.width,
    height: row.height,
    isPublished: row.is_published,
    year,
    ano: year,
    category: typeof legacy.category === "string" ? legacy.category : null,
    dominantColor: normalizeHexColor(legacy.dominant_color),
    createdAt: row.created_at,
    created_at: row.created_at,
    updatedAt: row.updated_at,
    updated_at: row.updated_at,
  };
}

function mapTeamMember(row: TableRow<"team_members">): ContentRecord {
  return {
    id: row.id,
    title: row.name,
    name: row.name,
    role: row.role,
    bio: row.bio,
    image: row.image_url,
    imageUrl: row.image_url,
    order: row.sort_order,
    isPublished: row.is_published,
    createdAt: row.created_at,
    created_at: row.created_at,
    updatedAt: row.updated_at,
    updated_at: row.updated_at,
  };
}

export async function listContent(
  kind: ContentKind,
  { publishedOnly = true, limit, offset = 0 }: ListContentOptions = {},
): Promise<ContentRecord[]> {
  if (
    (limit !== undefined &&
      (!Number.isInteger(limit) || limit < 1 || limit > 101)) ||
    !Number.isSafeInteger(offset) ||
    offset < 0
  )
    throw new Error("Invalid content page");
  const supabase = createSupabaseBrowserClient();

  if (kind === "courses") {
    let query = supabase.from("courses").select(PUBLIC_COURSE_COLUMNS);
    if (publishedOnly) {
      query = query.eq("is_published", true).in("status", ["open", "closed"]);
    }
    let ordered = query.order("created_at", { ascending: false });
    if (limit !== undefined)
      ordered = ordered.order("id").range(offset, offset + limit - 1);
    const { data, error } = await ordered;
    if (error) throw error;
    return (data ?? []).map(mapPublicCourse);
  }

  if (kind === "posts" || kind === "publicLibrary") {
    let query = supabase.from("posts").select(PUBLIC_POST_COLUMNS);
    if (publishedOnly) query = query.eq("is_published", true);
    if (kind === "publicLibrary") query = query.eq("type", "library");
    let ordered = query.order("created_at", { ascending: false });
    if (limit !== undefined)
      ordered = ordered.order("id").range(offset, offset + limit - 1);
    const { data, error } = await ordered;
    if (error) throw error;
    return (data ?? []).map(mapPublicPost);
  }

  if (kind === "gallery" || kind === "publicGallery") {
    let query = supabase.from("gallery_items").select(PUBLIC_GALLERY_COLUMNS);
    if (publishedOnly) query = query.eq("is_published", true);
    let ordered = query.order("created_at", { ascending: false });
    if (limit !== undefined)
      ordered = ordered.order("id").range(offset, offset + limit - 1);
    const { data, error } = await ordered;
    if (error) throw error;
    return (data ?? []).map(mapGalleryItem);
  }

  let query = supabase.from("team_members").select(PUBLIC_TEAM_COLUMNS);
  if (publishedOnly) query = query.eq("is_published", true);
  let ordered = query.order("sort_order", { ascending: true });
  if (limit !== undefined)
    ordered = ordered.order("id").range(offset, offset + limit - 1);
  const { data, error } = await ordered;
  if (error) throw error;
  return (data ?? []).map(mapTeamMember);
}

export function listPublishedContent(
  kind: ContentKind,
  options: Omit<ListContentOptions, "publishedOnly"> = {},
): Promise<ContentRecord[]> {
  return listContent(kind, { ...options, publishedOnly: true });
}

export async function listPublishedContentPage(
  kind: ContentKind,
  page = 0,
  pageSize = 12,
) {
  if (
    !Number.isSafeInteger(page) ||
    page < 0 ||
    !Number.isInteger(pageSize) ||
    pageSize < 1 ||
    pageSize > 100 ||
    !Number.isSafeInteger(page * pageSize)
  )
    throw new Error("Invalid content page");
  const rows = await listPublishedContent(kind, {
    offset: page * pageSize,
    limit: pageSize + 1,
  });
  return { items: rows.slice(0, pageSize), hasMore: rows.length > pageSize };
}

export function listPublishedCourses(): Promise<ContentRecord[]> {
  return listPublishedContent("courses");
}

export async function getPublicPageContent(
  key: string,
): Promise<Record<string, unknown> | null> {
  const supabase = createSupabaseBrowserClient();
  const { data, error } = await supabase
    .from("public_pages")
    .select("content")
    .eq("key", key)
    .eq("is_published", true)
    .maybeSingle();

  if (error) throw error;
  return data ? jsonObject(data.content) : null;
}

export async function getPublishedCourseByField(
  field: "id" | "slug",
  value: string,
): Promise<ContentRecord | null> {
  const { data, error } = await createSupabaseBrowserClient()
    .from("courses")
    .select(PUBLIC_COURSE_COLUMNS)
    .eq("is_published", true)
    .in("status", ["open", "closed"])
    .eq(field, value)
    .maybeSingle();
  if (error) throw error;
  return data ? mapPublicCourse(data) : null;
}
