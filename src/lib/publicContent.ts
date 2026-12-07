import { collection, getDocs, limit, query, where } from "firebase/firestore";
import { db } from "./firebase";

export type PublicProject = {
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
  sortOrder: number;
};

export type PublicMedia = {
  id: string;
  downloadURL: string;
  altAr: string;
  altFr: string;
  captionAr: string;
  captionFr: string;
  category: string;
  sortOrder: number;
};

export async function getPublishedProjects(): Promise<PublicProject[]> {
  if (!db) return [];
  const snapshot = await getDocs(query(collection(db, "projects"), where("status", "==", "published"), limit(100)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as Omit<PublicProject, "id">) }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}

export async function getPublishedMedia(): Promise<PublicMedia[]> {
  if (!db) return [];
  const snapshot = await getDocs(query(collection(db, "media"), where("status", "==", "published"), limit(200)));
  return snapshot.docs
    .map((item) => ({ id: item.id, ...(item.data() as Omit<PublicMedia, "id">) }))
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));
}
