import { collection, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { ref, uploadBytes } from "firebase/storage";
import { db, storage } from "./firebase";

export type EnquiryInput = {
  name: string;
  company: string;
  phone: string;
  email: string;
  service: string;
  location: string;
  details: string;
  locale: "ar" | "fr";
  website: string;
  attachments: File[];
};

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 5;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/heic"]);

export async function submitEnquiry(input: EnquiryInput): Promise<void> {
  if (!db || !storage) throw new Error("Firebase is not configured.");
  if (input.website.trim()) throw new Error("Invalid submission.");
  if (input.attachments.length > MAX_FILES) throw new Error("Too many attachments.");
  for (const file of input.attachments) {
    if (file.size > MAX_FILE_SIZE || !ALLOWED_TYPES.has(file.type)) {
      throw new Error("Invalid attachment.");
    }
  }

  const enquiryRef = doc(collection(db, "enquiries"));
  const uploaded: Array<{ path: string; name: string; type: string; size: number }> = [];

  try {
    for (const file of input.attachments) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-90) || "attachment";
      const path = `enquiry-attachments/${enquiryRef.id}/${crypto.randomUUID()}-${safeName}`;
      await uploadBytes(ref(storage, path), file, { contentType: file.type });
      uploaded.push({ path, name: file.name, type: file.type, size: file.size });
    }

    await setDoc(enquiryRef, {
      name: input.name.trim(),
      company: input.company.trim(),
      phone: input.phone.trim(),
      email: input.email.trim().toLowerCase(),
      service: input.service,
      location: input.location.trim(),
      details: input.details.trim(),
      locale: input.locale,
      status: "new",
      source: "website",
      attachments: uploaded,
      internalNotes: [],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    // Storage rules intentionally prevent unauthenticated deletion. Any orphaned
    // upload can be reviewed and removed by an administrator without weakening them.
    throw error;
  }
}
