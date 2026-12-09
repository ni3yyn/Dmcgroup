import {
  Timestamp, collection, doc, getDocs, limit, query, where, writeBatch, type Firestore,
} from "firebase/firestore";
import type { EnquiryStatus } from "./types";

export const DEMO_ENQUIRY_BATCH_ID = "dmc-enquiries-demo-v1";

type DemoEnquirySeed = {
  name: string; company: string; phone: string; email: string;
  service: "cleaning" | "construction" | "maintenance" | "real-estate";
  location: string; details: string; locale: "ar" | "fr"; status: EnquiryStatus; daysAgo: number;
};

const DEMO_ENQUIRIES: DemoEnquirySeed[] = [
  { name: "محمد أمين بن عيسى", company: "فندق النخيل — نموذج تجريبي", phone: "+213 000 000 001", email: "client01@example.com", service: "cleaning", location: "حيدرة، الجزائر العاصمة", details: "نرغب في عرض سعر لعقد تنظيف يومي يشمل الغرف والممرات والمساحات المشتركة، مع تحديد عدد العمال وفترات العمل المقترحة.", locale: "ar", status: "new", daysAgo: 0 },
  { name: "سارة قادري", company: "إقامة الواحة — نموذج تجريبي", phone: "+213 000 000 002", email: "client02@example.com", service: "maintenance", location: "باب الزوار، الجزائر العاصمة", details: "نحتاج إلى برنامج صيانة دورية للمصاعد والإنارة وشبكات المياه، مع آلية واضحة للتدخل عند الأعطال.", locale: "ar", status: "new", daysAgo: 1 },
  { name: "Yacine Belhadj", company: "Résidence El Bahia — Démo", phone: "+213 000 000 003", email: "client03@example.com", service: "construction", location: "Oran, Algérie", details: "Nous souhaitons recevoir une estimation pour la rénovation des parties communes, notamment les cages d'escalier, les peintures et les revêtements.", locale: "fr", status: "new", daysAgo: 2 },
  { name: "ليلى مراد", company: "", phone: "+213 000 000 004", email: "client04@example.com", service: "real-estate", location: "سطيف", details: "أبحث عن جهة تتولى متابعة تسيير عقار تجاري وصيانة مرافقه والتنسيق مع مقدمي الخدمات.", locale: "ar", status: "new", daysAgo: 3 },
  { name: "Nadia Boualem", company: "Gestion Immobilière Démo", phone: "+213 000 000 005", email: "client05@example.com", service: "real-estate", location: "Alger, Algérie", details: "Nous gérons plusieurs immeubles et souhaitons étudier une offre de gestion technique et de suivi des prestataires.", locale: "fr", status: "new", daysAgo: 4 },
  { name: "عبد الرحمن شريف", company: "مركز الأعمال — نموذج تجريبي", phone: "+213 000 000 006", email: "client06@example.com", service: "cleaning", location: "الشراقة، الجزائر العاصمة", details: "نحتاج إلى تنظيف يومي للمكاتب وقاعات الاجتماعات والاستقبال، مع إمكانية العمل خارج أوقات الدوام.", locale: "ar", status: "in_progress", daysAgo: 5 },
  { name: "Karim Bouziane", company: "Hôtel Atlas Démo", phone: "+213 000 000 007", email: "client07@example.com", service: "maintenance", location: "Constantine, Algérie", details: "Nous avons besoin d'un diagnostic des installations électriques et de plomberie, suivi d'un calendrier de maintenance préventive.", locale: "fr", status: "in_progress", daysAgo: 7 },
  { name: "ريم حداد", company: "عميل فردي — تجريبي", phone: "+213 000 000 008", email: "client08@example.com", service: "construction", location: "البليدة", details: "أرغب في تهيئة شقة سكنية وتجديد المطبخ والحمام، وأحتاج إلى معاينة أولية وتقدير للتكلفة.", locale: "ar", status: "in_progress", daysAgo: 9 },
  { name: "Mustapha Taher", company: "Résidence Les Jardins — Démo", phone: "+213 000 000 009", email: "client09@example.com", service: "cleaning", location: "Tipaza, Algérie", details: "Merci de nous transmettre une proposition pour le nettoyage hebdomadaire des espaces extérieurs et des parkings de la résidence.", locale: "fr", status: "quoted", daysAgo: 12 },
  { name: "إيمان قريشي", company: "شركة نموذجية لإدارة العقارات", phone: "+213 000 000 010", email: "client10@example.com", service: "maintenance", location: "وهران", details: "تمت معاينة المبنى ونرغب في استلام عرض السعر النهائي وجدول التدخلات الدورية المقترح.", locale: "ar", status: "quoted", daysAgo: 14 },
  { name: "Walid Mansouri", company: "Bureau Immobilier Démo", phone: "+213 000 000 011", email: "client11@example.com", service: "real-estate", location: "Annaba, Algérie", details: "Nous souhaitons confier le suivi administratif et opérationnel d'un petit portefeuille de biens immobiliers.", locale: "fr", status: "won", daysAgo: 18 },
  { name: "ياسمين بلقاسم", company: "إقامة تجريبية", phone: "+213 000 000 012", email: "client12@example.com", service: "cleaning", location: "تيبازة", details: "تم الاتفاق على نطاق تنظيف المرافق، ونرغب في تثبيت موعد بداية الخدمة وتفاصيل التنسيق.", locale: "ar", status: "won", daysAgo: 20 },
  { name: "Adel Aissaoui", company: "Syndic Résidence Démo", phone: "+213 000 000 013", email: "client13@example.com", service: "construction", location: "Tlemcen, Algérie", details: "Nous avons finalement reporté les travaux de remise en état. Nous reprendrons contact lorsque le budget sera confirmé.", locale: "fr", status: "lost", daysAgo: 23 },
  { name: "مريم بن صالح", company: "عميل فردي — تجريبي", phone: "+213 000 000 014", email: "client14@example.com", service: "real-estate", location: "قسنطينة", details: "الطلب غير مستعجل حاليًا، ونرغب في الاحتفاظ بالبيانات للعودة إلى المشروع لاحقًا.", locale: "ar", status: "lost", daysAgo: 26 },
  { name: "Samir Benyoussef", company: "Complexe Résidentiel Démo", phone: "+213 000 000 015", email: "client15@example.com", service: "maintenance", location: "Sétif, Algérie", details: "Le dossier est clôturé pour cette phase. Nous conservons vos coordonnées pour une prochaine consultation.", locale: "fr", status: "archived", daysAgo: 29 },
];

export async function seedDemoEnquiries(db: Firestore): Promise<{ created: number; alreadySeeded: boolean }> {
  const existing = await getDocs(query(collection(db, "enquiries"), where("demoBatchId", "==", DEMO_ENQUIRY_BATCH_ID), limit(1)));
  if (!existing.empty) return { created: 0, alreadySeeded: true };
  const batch = writeBatch(db);
  const now = Date.now();
  DEMO_ENQUIRIES.forEach(({ daysAgo, ...entry }, index) => {
    const createdAt = Timestamp.fromMillis(now - daysAgo * 24 * 60 * 60 * 1000);
    const id = "demo_enquiry_" + String(index + 1).padStart(2, "0");
    batch.set(doc(db, "enquiries", id), {
      ...entry, source: "demo", isDemo: true, demoBatchId: DEMO_ENQUIRY_BATCH_ID,
      createdAt, updatedAt: createdAt,
    });
  });
  await batch.commit();
  return { created: DEMO_ENQUIRIES.length, alreadySeeded: false };
}

export async function deleteDemoEnquiries(db: Firestore): Promise<number> {
  const existing = await getDocs(query(collection(db, "enquiries"), where("demoBatchId", "==", DEMO_ENQUIRY_BATCH_ID)));
  if (existing.empty) return 0;
  const batch = writeBatch(db);
  existing.docs.forEach((item) => batch.delete(item.ref));
  await batch.commit();
  return existing.size;
}
