import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "./firebase";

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
  attachments?: string[];
};

const SERVICES = new Set(["cleaning", "construction", "maintenance", "real-estate"]);
const MAX_ATTACHMENTS = 3;

export async function submitEnquiry(input: EnquiryInput): Promise<void> {
  if (!db) throw new Error("Enquiry service is not configured.");
  if (input.website.trim()) throw new Error("Invalid submission.");
  if (!SERVICES.has(input.service)) throw new Error("Invalid service.");

  const attachments = input.attachments || [];
  if (!Array.isArray(attachments) || attachments.length > MAX_ATTACHMENTS ||
      attachments.some((url) => typeof url !== "string" ||
        url.length > 2048 ||
        !/^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/image\/upload\//.test(url))) {
    throw new Error("Invalid enquiry attachments.");
  }

  await addDoc(collection(db, "enquiries"), {
    name: input.name.trim(),
    company: input.company.trim(),
    phone: input.phone.trim(),
    email: input.email.trim().toLowerCase(),
    service: input.service,
    location: input.location.trim(),
    details: input.details.trim(),
    locale: input.locale,
    attachments,
    status: "new",
    source: "website",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
