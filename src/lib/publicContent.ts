import { collection, documentId, getDocs, limit, orderBy, query, startAfter, where, type DocumentData, type QueryConstraint, type QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "./firebase";
import type { ContentBlock, ContentType, SiteContent } from "./contentModel";
export type PublicContent = SiteContent;
export type PublicProject = Pick<SiteContent,
  "id" | "slug" | "titleAr" | "titleFr" | "summaryAr" | "summaryFr" |
  "descriptionAr" | "descriptionFr" | "category" | "location" |
  "completedAt" | "coverImageUrl" | "sortOrder"
>;
export type PublicMedia = {
  id: string; downloadURL: string; altAr: string; altFr: string;
  captionAr: string; captionFr: string; category: string; sortOrder: number;
};
const isContentType = (value: unknown): value is ContentType =>
  value === "project" || value === "news" || value === "article" || value === "announcement" || value === "job";

export function normalizeContent(id: string, raw: Record<string, unknown>, source: "content" | "projects"): PublicContent {
  const contentType = isContentType(raw.contentType) ? raw.contentType : "project";
  const descriptionAr = typeof raw.descriptionAr === "string" ? raw.descriptionAr : "";
  const descriptionFr = typeof raw.descriptionFr === "string" ? raw.descriptionFr : "";
  const storedBlocks = Array.isArray(raw.blocks) ? raw.blocks as ContentBlock[] : [];
  const legacyBlocks: ContentBlock[] = descriptionAr || descriptionFr
    ? [{ id: "legacy-description", type: "paragraph", textAr: descriptionAr, textFr: descriptionFr }]
    : [];
  const stringValue = (key: string, fallback = "") => typeof raw[key] === "string" ? raw[key] as string : fallback;
  return {
    id, contentType, slug: stringValue("slug", id),
    titleAr: stringValue("titleAr"), titleFr: stringValue("titleFr"),
    subtitleAr: stringValue("subtitleAr"), subtitleFr: stringValue("subtitleFr"),
    summaryAr: stringValue("summaryAr"), summaryFr: stringValue("summaryFr"),
    descriptionAr, descriptionFr, blocks: storedBlocks.length ? storedBlocks : legacyBlocks,
    category: stringValue("category"),
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === "string") : [],
    location: stringValue("location"), completedAt: stringValue("completedAt"),
    publishedAt: stringValue("publishedAt", stringValue("completedAt")), expiresAt: stringValue("expiresAt"),
    authorAr: stringValue("authorAr"), authorFr: stringValue("authorFr"),
    coverImageUrl: stringValue("coverImageUrl"), coverImageAltAr: stringValue("coverImageAltAr"),
    coverImageAltFr: stringValue("coverImageAltFr"),
    status: raw.status === "published" || raw.status === "archived" ? raw.status : "draft",
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : 0, featured: raw.featured === true,
    heroLayout: raw.heroLayout === "immersive" || raw.heroLayout === "compact" ? raw.heroLayout : "editorial",
    contentWidth: raw.contentWidth === "narrow" || raw.contentWidth === "wide" ? raw.contentWidth : "standard",
    showCoverImage: raw.showCoverImage !== false, showPublishedDate: raw.showPublishedDate !== false,
    showAuthor: raw.showAuthor === true,
    seoTitleAr: stringValue("seoTitleAr"), seoTitleFr: stringValue("seoTitleFr"),
    seoDescriptionAr: stringValue("seoDescriptionAr"), seoDescriptionFr: stringValue("seoDescriptionFr"),
    source, updatedAt: raw.updatedAt, createdAt: raw.createdAt,
  };
}
function publishedOrder(a: PublicContent, b: PublicContent) {
  if (a.featured !== b.featured) return a.featured ? -1 : 1;
  const dateA = Date.parse(a.publishedAt || "") || 0;
  const dateB = Date.parse(b.publishedAt || "") || 0;
  if (dateA !== dateB) return dateB - dateA;
  return (a.sortOrder || 0) - (b.sortOrder || 0);
}
const PUBLIC_CONTENT_PAGE_SIZE = 100;

async function loadPublishedCollection(source: "content" | "projects", slug?: string): Promise<PublicContent[]> {
  if (!db) {
    if (slug) throw new Error("Firestore is unavailable; article content could not be revalidated.");
    return [];
  }

  const items: PublicContent[] = [];
  let cursor: QueryDocumentSnapshot<DocumentData> | undefined;
  const today = new Date().toISOString().slice(0, 10);

  while (true) {
    const constraints: QueryConstraint[] = [
      where("status", "==", "published"),
      orderBy(documentId(), "asc"),
    ];
    if (cursor) constraints.push(startAfter(cursor));
    constraints.push(limit(PUBLIC_CONTENT_PAGE_SIZE));

    const snapshot = await getDocs(query(collection(db, source), ...constraints));
    for (const document of snapshot.docs) {
      const item = normalizeContent(document.id, document.data(), source);
      if (item.contentType === "job" && item.expiresAt && item.expiresAt < today) continue;
      if (slug) {
        if (item.slug === slug) return [item];
      } else {
        items.push(item);
      }
    }

    if (snapshot.docs.length < PUBLIC_CONTENT_PAGE_SIZE) break;
    const nextCursor = snapshot.docs[snapshot.docs.length - 1];
    if (cursor?.id === nextCursor.id) {
      throw new Error("Firestore pagination did not advance while reading " + source + ".");
    }
    cursor = nextCursor;
  }

  return items;
}

export async function getPublishedContent(): Promise<PublicContent[]> {
  const [contentItems, projectItems] = await Promise.all([
    loadPublishedCollection("content"),
    loadPublishedCollection("projects"),
  ]);
  return [...contentItems, ...projectItems].sort(publishedOrder);
}

export async function getPublishedContentBySlug(slug: string): Promise<PublicContent | null> {
  const [contentItems, projectItems] = await Promise.all([
    loadPublishedCollection("content", slug),
    loadPublishedCollection("projects", slug),
  ]);
  return contentItems[0] || projectItems[0] || null;
}
export async function getPublishedProjects(): Promise<PublicProject[]> {
  const items = await getPublishedContent();
  return items.filter((item) => item.contentType === "project")
    .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
    .map(({ id, slug, titleAr, titleFr, summaryAr, summaryFr, descriptionAr, descriptionFr, category, location, completedAt, coverImageUrl, sortOrder }) => ({
      id, slug, titleAr, titleFr, summaryAr, summaryFr, descriptionAr, descriptionFr, category, location, completedAt, coverImageUrl, sortOrder,
    }));
}
export async function getPublishedMedia(): Promise<PublicMedia[]> {
  if (!db) return [];
  const snapshot = await getDocs(query(collection(db, "media"), where("status", "==", "published"), limit(200)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as Omit<PublicMedia, "id">) }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
