export const CONTENT_TYPES = ["project", "news", "article", "announcement", "job"] as const;
export type ContentType = typeof CONTENT_TYPES[number];
export type ContentStatus = "draft" | "published" | "archived";
export type ContentHeroLayout = "editorial" | "immersive" | "compact";
export type ContentWidth = "narrow" | "standard" | "wide";
export type ContentBlockType = "heading" | "paragraph" | "image" | "quote" | "list" | "callout" | "divider";
export type ContentBlock = {
  id: string; type: ContentBlockType; textAr?: string; textFr?: string;
  imageUrl?: string; imageAltAr?: string; imageAltFr?: string;
  captionAr?: string; captionFr?: string; itemsAr?: string[]; itemsFr?: string[];
};
export type SiteContent = {
  id: string; contentType: ContentType; slug: string;
  titleAr: string; titleFr: string; subtitleAr: string; subtitleFr: string;
  summaryAr: string; summaryFr: string; descriptionAr: string; descriptionFr: string;
  blocks: ContentBlock[]; category: string; tags: string[]; location: string;
  completedAt: string; publishedAt: string; expiresAt: string; authorAr: string; authorFr: string;
  coverImageUrl: string; coverImageAltAr: string; coverImageAltFr: string;
  status: ContentStatus; sortOrder: number; featured: boolean;
  heroLayout: ContentHeroLayout; contentWidth: ContentWidth;
  showCoverImage: boolean; showPublishedDate: boolean; showAuthor: boolean;
  seoTitleAr: string; seoTitleFr: string; seoDescriptionAr: string; seoDescriptionFr: string;
  source?: "content" | "projects"; updatedAt?: unknown; createdAt?: unknown;
};
export const CONTENT_TYPE_LABELS: Record<ContentType, { ar: string; fr: string }> = {
  project: { ar: "مشروع", fr: "Projet" }, news: { ar: "خبر", fr: "Actualité" },
  article: { ar: "مقال", fr: "Article" }, announcement: { ar: "إعلان", fr: "Annonce" },
  job: { ar: "فرصة عمل", fr: "Offre d'emploi" },
};
