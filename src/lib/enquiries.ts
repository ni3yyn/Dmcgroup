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

  const savedEnquiry = await addDoc(collection(db, "enquiries"), {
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

  // The API sends only the acknowledgement for this saved enquiry. Delivery
  // failure must not turn a successfully recorded enquiry into a failed form.
  try {
    const response = await fetch("https://mail-api.dmcgroupe.com/public/enquiry-confirmation", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enquiryId: savedEnquiry.id }),
      cache: "no-store",
    });
    if (!response.ok) {
      const result = await response.json().catch(() => ({}));
      throw new Error(typeof result.error === "string" ? result.error : "Confirmation email request failed.");
    }
  } catch (error) {
    console.error("[DMC] Inquiry saved, but its confirmation email could not be sent.", error);
  }
}
