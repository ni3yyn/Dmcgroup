import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { auth, db } from "../lib/firebase";
import type { AdminActivity } from "./types";

export async function logAdminActivity(
  action: string,
  entityType: AdminActivity["entityType"],
  entityId: string,
  summary: string,
): Promise<void> {
  if (!db) throw new Error("Database unavailable.");
  await addDoc(collection(db, "adminActivity"), {
    action,
    entityType,
    entityId,
    summary,
    actor: auth?.currentUser?.email || "admin",
    createdAt: serverTimestamp(),
  });
}

export function formatAdminDate(value: unknown, includeTime = false): string {
  if (!value) return "—";
  let date: Date | null = null;
  if (value instanceof Date) date = value;
  else if (typeof value === "object" && value !== null && "toDate" in value &&
      typeof (value as { toDate?: unknown }).toDate === "function") {
    date = (value as { toDate: () => Date }).toDate();
  }
  if (!date || Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("ar-DZ", includeTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" }).format(date);
}
