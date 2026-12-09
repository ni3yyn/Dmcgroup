import type { Timestamp } from "firebase/firestore";

export type EnquiryStatus = "new" | "in_progress" | "quoted" | "won" | "lost" | "archived";

export type Enquiry = {
  id: string;
  name: string;
  company?: string;
  phone: string;
  email: string;
  service: string;
  location: string;
  details: string;
  locale: "ar" | "fr";
  status: EnquiryStatus;
  attachments?: string[];
  isDemo?: boolean;
  demoBatchId?: string;
  internalNotes?: Array<{ id: string; text: string; author: string; createdAt: Date }>;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
};

export type Project = {
  id: string;
  slug: string;
  titleAr: string;
  titleFr: string;
  summaryAr: string;
  summaryFr: string;
  descriptionAr: string;
  descriptionFr: string;
  category: string;
  location: string;
  completedAt: string;
  coverImageUrl: string;
  status: "draft" | "published" | "archived";
  sortOrder: number;
  updatedAt?: Timestamp | Date;
};

export type MediaItem = {
  id: string;
  publicId: string;
  downloadURL: string;
  fileName: string;
  contentType: string;
  size: number;
  altAr: string;
  altFr: string;
  captionAr: string;
  captionFr: string;
  category: string;
  status: "draft" | "published" | "archived";
  sortOrder: number;
  createdAt?: Timestamp | Date;
  updatedAt?: Timestamp | Date;
};

export type AdminActivity = {
  id: string;
  action: string;
  entityType: "enquiry" | "project" | "content" | "media";
  entityId: string;
  summary: string;
  actor: string;
  createdAt?: Timestamp | Date;
};

export function toDate(value: unknown): Date | null {
  if (value instanceof Date) return value;
  if (value && typeof value === "object" && "toDate" in value &&
      typeof (value as { toDate?: unknown }).toDate === "function") {
    return (value as { toDate: () => Date }).toDate();
  }
  return null;
}
