import { collection, getDocs, limit, query, where } from "firebase/firestore";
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

function normalizeContent(id: string, raw: Record<string, unknown>, source: "content" | "projects"): PublicContent {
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
export async function getPublishedContent(): Promise<PublicContent[]> {
  if (!db) return [];
  const [contentSnapshot, projectSnapshot] = await Promise.all([
    getDocs(query(collection(db, "content"), where("status", "==", "published"), limit(200))),
    getDocs(query(collection(db, "projects"), where("status", "==", "published"), limit(200))),
  ]);
  const today = new Date().toISOString().slice(0, 10);
  return [
    ...contentSnapshot.docs.map((item) => normalizeContent(item.id, item.data(), "content")),
    ...projectSnapshot.docs.map((item) => normalizeContent(item.id, item.data(), "projects")),
  ].filter((item) => item.contentType !== "job" || !item.expiresAt || item.expiresAt >= today).sort(publishedOrder);
}
export async function getPublishedContentBySlug(slug: string): Promise<PublicContent | null> {
  const items = await getPublishedContent();
  return items.find((item) => item.slug === slug) || null;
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
