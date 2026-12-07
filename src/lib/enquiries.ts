import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db, isAppCheckConfigured } from "./firebase";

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
};

const SERVICES = new Set(["cleaning", "construction", "maintenance", "real-estate"]);

export async function submitEnquiry(input: EnquiryInput): Promise<void> {
  if (!db || !isAppCheckConfigured) throw new Error("Enquiry service is not configured.");
  if (input.website.trim()) throw new Error("Invalid submission.");
  if (!SERVICES.has(input.service)) throw new Error("Invalid service.");

  await addDoc(collection(db, "enquiries"), {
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
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
}
