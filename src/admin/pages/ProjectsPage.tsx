import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { content } from "../../content";
import { ContentArticleView } from "../../components/common/ContentArticleView";
import { isCloudinaryConfigured, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { ContentBlock, ContentBlockType, ContentHeroLayout, ContentStatus, ContentType, ContentWidth, SiteContent } from "../../lib/contentModel";
import { CONTENT_TYPE_LABELS } from "../../lib/contentModel";
import { DEMO_BATCH_ID, DEMO_CONTENT_ITEMS, DEMO_MEDIA_ITEMS } from "../demoContent";
import { AdminButton, AdminEmptyState, AdminFeedback, AdminField, AdminLoadingState, AdminModal, AdminPageHeading, AdminSearchInput, AdminSelect, AdminStatusPill } from "../components";
import "../content-editor.css";

type ContentDraft = Omit<SiteContent, "id" | "source" | "updatedAt" | "createdAt">;
const emptyForm: ContentDraft = {
  contentType: "news", slug: "", titleAr: "", titleFr: "", subtitleAr: "", subtitleFr: "",
  summaryAr: "", summaryFr: "", descriptionAr: "", descriptionFr: "", blocks: [],
  category: "", tags: [], location: "", completedAt: "", publishedAt: "", expiresAt: "",
  authorAr: "", authorFr: "", coverImageUrl: "", coverImageAltAr: "", coverImageAltFr: "",
  status: "draft", sortOrder: 0, featured: false, heroLayout: "editorial", contentWidth: "standard",
  showCoverImage: true, showPublishedDate: true, showAuthor: false,
  seoTitleAr: "", seoTitleFr: "", seoDescriptionAr: "", seoDescriptionFr: "",
};
const typeOptions = (Object.entries(CONTENT_TYPE_LABELS) as [ContentType, { ar: string; fr: string }][])
  .map(([value, label]) => ({ value, label: label.ar }));
const statusLabels: Record<ContentStatus, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };
const blockLabels: Record<ContentBlockType, string> = {
  heading: "عنوان فرعي", paragraph: "فقرة نصية", image: "صورة مع تعليق",
  quote: "اقتباس", list: "قائمة", callout: "ملاحظة بارزة", divider: "فاصل",
};
const blockOptions = Object.entries(blockLabels).map(([value, label]) => ({ value, label }));
const layoutOptions = [
  { value: "editorial", label: "تحريري — عنوان وصورة" },
  { value: "immersive", label: "صورة ممتدة — عنوان بارز" },
  { value: "compact", label: "موجز — عنوان مدمج" },
];
const widthOptions = [
  { value: "narrow", label: "ضيّق — قراءة مريحة" },
  { value: "standard", label: "قياسي" },
  { value: "wide", label: "عريض — صور ونصوص ممتدة" },
];
const today = () => new Date().toISOString().slice(0, 10);
const blockId = () => "block-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 7);

function normalizeItem(id: string, raw: Record<string, unknown>, source: "content" | "projects"): SiteContent {
  const strings = (key: string) => typeof raw[key] === "string" ? raw[key] as string : "";
  const descriptionAr = strings("descriptionAr");
  const descriptionFr = strings("descriptionFr");
  const blocks = Array.isArray(raw.blocks) ? raw.blocks as ContentBlock[] : [];
  const legacyBlocks: ContentBlock[] = descriptionAr || descriptionFr
    ? [{ id: "legacy-description", type: "paragraph", textAr: descriptionAr, textFr: descriptionFr }]
    : [];
  const contentType = raw.contentType === "news" || raw.contentType === "article" || raw.contentType === "announcement" || raw.contentType === "job" ? raw.contentType : "project";
  return {
    ...emptyForm,
    ...raw,
    id,
    source,
    contentType,
    slug: strings("slug") || id,
    titleAr: strings("titleAr"), titleFr: strings("titleFr"),
    subtitleAr: strings("subtitleAr"), subtitleFr: strings("subtitleFr"),
    summaryAr: strings("summaryAr"), summaryFr: strings("summaryFr"),
    descriptionAr, descriptionFr,
    blocks: blocks.length ? blocks : legacyBlocks,
    category: strings("category"),
    tags: Array.isArray(raw.tags) ? raw.tags.filter((tag): tag is string => typeof tag === "string") : [],
    location: strings("location"), completedAt: strings("completedAt"),
    publishedAt: strings("publishedAt") || strings("completedAt"), expiresAt: strings("expiresAt"),
    authorAr: strings("authorAr"), authorFr: strings("authorFr"),
    coverImageUrl: strings("coverImageUrl"), coverImageAltAr: strings("coverImageAltAr"), coverImageAltFr: strings("coverImageAltFr"),
    status: raw.status === "published" || raw.status === "archived" ? raw.status : "draft",
    sortOrder: typeof raw.sortOrder === "number" ? raw.sortOrder : 0,
    featured: raw.featured === true,
    heroLayout: raw.heroLayout === "immersive" || raw.heroLayout === "compact" ? raw.heroLayout : "editorial",
    contentWidth: raw.contentWidth === "narrow" || raw.contentWidth === "wide" ? raw.contentWidth : "standard",
    showCoverImage: raw.showCoverImage !== false, showPublishedDate: raw.showPublishedDate !== false,
    showAuthor: raw.showAuthor === true,
    seoTitleAr: strings("seoTitleAr"), seoTitleFr: strings("seoTitleFr"),
    seoDescriptionAr: strings("seoDescriptionAr"), seoDescriptionFr: strings("seoDescriptionFr"),
  } as SiteContent;
}

const ARABIC_SLUG_LETTERS: Record<string, string> = {
  ا: "a", أ: "a", إ: "i", آ: "a", ء: "", ب: "b", ت: "t", ث: "th",
  ج: "j", ح: "h", خ: "kh", د: "d", ذ: "dh", ر: "r", ز: "z", س: "s",
  ش: "sh", ص: "s", ض: "d", ط: "t", ظ: "z", ع: "a", غ: "gh", ف: "f",
  ق: "q", ك: "k", ل: "l", م: "m", ن: "n", ه: "h", و: "w", ي: "y",
  ى: "a", ة: "a", ؤ: "w", ئ: "y", ٱ: "a",
};
function safeSlug(value: string, fallback: string) {
  const latinized = Array.from(value.trim()).map((character) => ARABIC_SLUG_LETTERS[character] ?? character).join("");
  const slug = latinized.toLocaleLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || fallback + "-" + Date.now().toString(36);
}
function CharacterCount({ value, max }: { value: string; max: number }) {
  const count = value.length;
  return <span className={"admin-content-character-count" + (count > max * 0.9 ? " is-near-limit" : "")}>{count.toLocaleString("ar-DZ")} / {max.toLocaleString("ar-DZ")}</span>;
}
function hasContent(blocks: ContentBlock[], language: "ar" | "fr") {
  return blocks.some((block) => {
    if (block.type === "divider") return false;
    if (block.type === "image") return Boolean(block.imageUrl);
    if (block.type === "list") return (language === "ar" ? block.itemsAr : block.itemsFr)?.some((line) => line.trim()) || false;
    return Boolean((language === "ar" ? block.textAr : block.textFr)?.trim());
  });
}
function sorted(items: SiteContent[]) {
  return [...items].sort((a, b) => {
    const dateA = Date.parse(a.publishedAt || "") || 0;
    const dateB = Date.parse(b.publishedAt || "") || 0;
    return dateB - dateA || a.titleAr.localeCompare(b.titleAr, "ar");
  });
}

export default function ProjectsPage() {
  const [items, setItems] = useState<SiteContent[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<SiteContent | null>(null);
  const [form, setForm] = useState<ContentDraft>(emptyForm);
  const [newBlockType, setNewBlockType] = useState<ContentBlockType>("paragraph");
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success" | "notice">("error");
  const [loading, setLoading] = useState(true);
  const [demoBusy, setDemoBusy] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [advancedMode, setAdvancedMode] = useState(false);
  const [previewLanguage, setPreviewLanguage] = useState<"ar" | "fr">("ar");
  const [mobileWorkspaceTab, setMobileWorkspaceTab] = useState<"editor" | "preview">("editor");
  const [modalClosing, setModalClosing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<{ title?: boolean; body?: boolean }>({});
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    let contentItems: SiteContent[] = [];
    let legacyProjects: SiteContent[] = [];
    let contentReady = false;
    let projectsReady = false;
    const refresh = () => setItems(sorted([...contentItems, ...legacyProjects]));
    const finish = () => { if (contentReady && projectsReady) setLoading(false); };
    const fail = () => { setMessage("تعذر تحميل بعض المحتوى. تحقق من صلاحيات Firestore."); setMessageTone("error"); setLoading(false); };
    const stopContent = onSnapshot(collection(db, "content"), (snapshot) => {
      contentItems = snapshot.docs.map((item) => normalizeItem(item.id, item.data(), "content"));
      contentReady = true; refresh(); finish();
    }, fail);
    const stopProjects = onSnapshot(collection(db, "projects"), (snapshot) => {
      legacyProjects = snapshot.docs.map((item) => normalizeItem(item.id, item.data(), "projects"));
      projectsReady = true; refresh(); finish();
    }, fail);
    return () => { stopContent(); stopProjects(); };
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
  }, []);

  const previewItem = useMemo<SiteContent>(() => ({
    ...form,
    id: editing?.id || "dmc-live-preview",
    source: editing?.source || "content",
    updatedAt: editing?.updatedAt,
    createdAt: editing?.createdAt,
  }), [form, editing]);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const typeMatch = typeFilter === "all" || item.contentType === typeFilter;
      const statusMatch = statusFilter === "all" || item.status === statusFilter;
      const searchable = [item.titleAr, item.titleFr, item.slug, item.category, item.location, ...item.tags]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return typeMatch && statusMatch && (!term || searchable.includes(term));
    });
  }, [items, search, typeFilter, statusFilter]);

  function clearValidation(field: "title" | "body") {
    if (!validationErrors[field]) return;
    setValidationErrors((current) => ({ ...current, [field]: false }));
    setMessage("");
  }
  function change<K extends keyof ContentDraft>(key: K, value: ContentDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    if (key === "titleAr") clearValidation("title");
    if (key === "summaryAr") clearValidation("body");
    setFormDirty(true);
  }
  function closeEditor(skipConfirmation = false, allowBusy = false) {
    if ((busy && !allowBusy) || uploading || modalClosing) return;
    if (!skipConfirmation && formDirty && !window.confirm("لديك تعديلات غير محفوظة. هل تريد إغلاق المحرر وفقدانها؟")) return;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setModalClosing(true);
    setFormDirty(false);
    closeTimerRef.current = window.setTimeout(() => {
      setModalOpen(false);
      setModalClosing(false);
      closeTimerRef.current = null;
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 240);
  }
  function duplicateBlock(index: number) {
    setForm((current) => {
      const original = current.blocks[index];
      if (!original) return current;
      const copy: ContentBlock = {
        ...original,
        id: blockId(),
        itemsAr: original.itemsAr ? [...original.itemsAr] : undefined,
        itemsFr: original.itemsFr ? [...original.itemsFr] : undefined,
      };
      return { ...current, blocks: [...current.blocks.slice(0, index + 1), copy, ...current.blocks.slice(index + 1)] };
    });
    setFormDirty(true);
  }
  function openNew() {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setModalClosing(false);
    setAdvancedMode(false);
    setPreviewLanguage("ar");
    setMobileWorkspaceTab("editor");
    setEditing(null);
    setForm({ ...emptyForm, publishedAt: today() });
    setValidationErrors({});
    setMessage("");
    setFormDirty(false);
    setNewBlockType("paragraph");
    setModalOpen(true);
  }
  function openEdit(item: SiteContent) {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setModalClosing(false);
    setAdvancedMode(false);
    setPreviewLanguage("ar");
    setMobileWorkspaceTab("editor");
    setEditing(item);
    setForm({
      ...emptyForm,
      contentType: item.contentType,
      slug: item.slug || "",
      titleAr: item.titleAr || "", titleFr: item.titleFr || "",
      subtitleAr: item.subtitleAr || "", subtitleFr: item.subtitleFr || "",
      summaryAr: item.summaryAr || "", summaryFr: item.summaryFr || "",
      descriptionAr: item.descriptionAr || "", descriptionFr: item.descriptionFr || "",
      blocks: item.blocks || [],
      category: item.category || "", tags: item.tags || [],
      location: item.location || "", completedAt: item.completedAt || "",
      publishedAt: item.publishedAt || "", expiresAt: item.expiresAt || "",
      authorAr: item.authorAr || "", authorFr: item.authorFr || "",
      coverImageUrl: item.coverImageUrl || "", coverImageAltAr: item.coverImageAltAr || "",
      coverImageAltFr: item.coverImageAltFr || "", status: item.status || "draft",
      sortOrder: item.sortOrder || 0, featured: item.featured === true,
      heroLayout: item.heroLayout || "editorial", contentWidth: item.contentWidth || "standard",
      showCoverImage: item.showCoverImage !== false, showPublishedDate: item.showPublishedDate !== false,
      showAuthor: item.showAuthor === true,
      seoTitleAr: item.seoTitleAr || "", seoTitleFr: item.seoTitleFr || "",
      seoDescriptionAr: item.seoDescriptionAr || "", seoDescriptionFr: item.seoDescriptionFr || "",
    });
    setNewBlockType("paragraph");
    setMessage("");
    setValidationErrors({});
    setFormDirty(false);
    setModalOpen(true);
  }

  function addBlock() {
    const block: ContentBlock = { id: blockId(), type: newBlockType };
    if (newBlockType === "list") { block.itemsAr = []; block.itemsFr = []; }
    setForm((current) => ({ ...current, blocks: [...current.blocks, block] }));
    clearValidation("body");
    setFormDirty(true);
  }
  function addQuickBlock(type: "heading" | "paragraph" | "image") {
    const block: ContentBlock = { id: blockId(), type };
    setForm((current) => ({ ...current, blocks: [...current.blocks, block] }));
    clearValidation("body");
    setFormDirty(true);
  }
  function updateBlock(index: number, patch: Partial<ContentBlock>) {
    setForm((current) => ({ ...current, blocks: current.blocks.map((block, i) => i === index ? { ...block, ...patch } : block) }));
    clearValidation("body");
    setFormDirty(true);
  }
  function moveBlock(index: number, direction: -1 | 1) {
    setForm((current) => {
      const next = [...current.blocks];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, blocks: next };
    });
    setFormDirty(true);
  }
  function removeBlock(index: number) {
    setForm((current) => ({ ...current, blocks: current.blocks.filter((_, i) => i !== index) }));
    setFormDirty(true);
  }

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    setUploading(true); setMessage("");
    try {
      const image = await uploadCloudinaryImage(file, "content");
      change("coverImageUrl", image.secureUrl);
      setFormDirty(true);
      setMessage("تم رفع صورة الغلاف بنجاح."); setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة."); setMessageTone("error");
    } finally { setUploading(false); }
  }
  async function uploadBlockImage(index: number, event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    setUploading(true); setMessage("");
    try {
      const image = await uploadCloudinaryImage(file, "content");
      updateBlock(index, { imageUrl: image.secureUrl });
      setMessage("تم رفع الصورة داخل المقال."); setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة."); setMessageTone("error");
    } finally { setUploading(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy || uploading) return;
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const submitAction = submitter instanceof HTMLButtonElement ? submitter.value : "";
    const saveStatus: ContentStatus = !advancedMode && (submitAction === "publish" || submitAction === "draft")
      ? (submitAction === "publish" ? "published" : "draft")
      : form.status;
    if (!form.titleAr.trim()) {
      setValidationErrors({ title: true, body: false });
      setMessage("العنوان الرئيسي مطلوب. أدخل عنواناً قبل حفظ المحتوى أو نشره.");
      setMessageTone("error");
      document.getElementById(advancedMode ? "content-title-ar" : "quick-content-title")?.focus();
      return;
    }
    const hasPublishContent = Boolean(form.summaryAr.trim() || hasContent(form.blocks, "ar"));
    if (saveStatus === "published" && !hasPublishContent) {
      setValidationErrors({ title: false, body: true });
      setMessage("لا يمكن النشر دون محتوى. أضف ملخصاً أو فقرة نصية أو صورة واحدة على الأقل.");
      setMessageTone("error");
      document.getElementById(advancedMode ? "content-section-body" : "quick-content-body")
        ?.scrollIntoView({ block: "center", behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      return;
    }
    setValidationErrors({});
    const slug = safeSlug(form.slug || form.titleAr || form.titleFr, form.contentType);
    const normalizedSlug = slug.toLocaleLowerCase("en-US");
    const duplicate = items.some((item) =>
      item.slug.toLocaleLowerCase("en-US") === normalizedSlug &&
      !(editing && item.id === editing.id && item.source === editing.source)
    );
    if (duplicate) { setMessage("هذا الرابط مستخدم في محتوى آخر. اختر رابطاً مختلفاً."); setMessageTone("error"); return; }
    setBusy(true); setMessage(""); setValidationErrors({});
    const publishedAt = saveStatus === "published" ? (form.publishedAt || today()) : form.publishedAt;
    const data = { ...form, status: saveStatus, slug, publishedAt, sortOrder: Number(form.sortOrder) || 0, updatedAt: serverTimestamp() };
    try {
      let id = editing?.id || "";
      const source = editing?.source === "projects" ? "projects" : "content";
      if (editing) await updateDoc(doc(db, source, editing.id), data);
      else {
        const created = await addDoc(collection(db, "content"), { ...data, createdAt: serverTimestamp() });
        id = created.id;
      }
      try {
        const activityType = source === "projects" && form.contentType === "project" ? "project" : "content";
        await logAdminActivity(editing ? "content_updated" : "content_created", activityType, id,
          (editing ? "تحديث محتوى: " : "إضافة محتوى: ") + (form.titleAr || form.titleFr));
      } catch { /* Saving publication content must not be reported as failed if the activity log is unavailable. */ }
      setFormDirty(false);
      setMessage(editing ? "تم تحديث المحتوى بنجاح." : "تمت إضافة المحتوى بنجاح.");
      setMessageTone("success");
      closeEditor(true, true);
    } catch {
      setMessage("تعذر حفظ المحتوى. تحقق من صلاحيات Firestore وحاول مجدداً."); setMessageTone("error");
    } finally { setBusy(false); }
  }

  async function archive(item: SiteContent) {
    if (!db || !window.confirm("أرشفة هذا المحتوى؟ سيختفي من الموقع العام.")) return;
    try {
      await updateDoc(doc(db, item.source === "projects" ? "projects" : "content", item.id), {
        status: "archived", updatedAt: serverTimestamp(),
      });
      try { await logAdminActivity("content_archived", "content", item.id, "أرشفة محتوى: " + item.titleAr); } catch { /* no-op */ }
      setMessage("تمت أرشفة المحتوى."); setMessageTone("success");
    } catch { setMessage("تعذرت أرشفة المحتوى."); setMessageTone("error"); }
  }


  async function seedDemoLibrary() {
    if (!db || demoBusy) return;
    if (!window.confirm("ستُنشر 15 نموذج محتوى و8 صور تجريبية على الموقع العام. ستظهر عليها تسميات واضحة بأنها أمثلة، والصور روابط مؤقتة وليست ملفات Cloudinary. هل تريد المتابعة؟")) return;
    setDemoBusy(true);
    setMessage("");
    try {
      const [contentSnapshot, projectSnapshot, mediaSnapshot] = await Promise.all([
        getDocs(collection(db, "content")),
        getDocs(collection(db, "projects")),
        getDocs(collection(db, "media")),
      ]);
      const existingSlugs = new Set(
        [...contentSnapshot.docs, ...projectSnapshot.docs]
          .map((item) => typeof item.data().slug === "string" ? item.data().slug.toLowerCase() : "")
          .filter(Boolean)
      );
      const existingContentIds = new Set(contentSnapshot.docs.map((item) => item.id));
      const existingMediaIds = new Set(mediaSnapshot.docs.map((item) => item.id));
      const contentToAdd = DEMO_CONTENT_ITEMS.filter((item) =>
        !existingSlugs.has(item.slug.toLowerCase()) && !existingContentIds.has("demo-" + item.slug)
      );
      const mediaToAdd = DEMO_MEDIA_ITEMS.filter((item) => !existingMediaIds.has("demo-" + item.publicId.split("/").pop()));
      if (!contentToAdd.length && !mediaToAdd.length) {
        setMessage("النماذج التجريبية موجودة مسبقاً. لم تتم إضافة نسخ مكررة.");
        setMessageTone("notice");
        return;
      }
      const batch = writeBatch(db);
      for (const item of contentToAdd) {
        batch.set(doc(db, "content", "demo-" + item.slug), {
          ...item, demoBatchId: DEMO_BATCH_ID,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      }
      for (const item of mediaToAdd) {
        const mediaId = "demo-" + item.publicId.split("/").pop();
        batch.set(doc(db, "media", mediaId), {
          ...item, demoBatchId: DEMO_BATCH_ID,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
      try {
        await logAdminActivity("demo_content_seeded", "content", DEMO_BATCH_ID,
          "إضافة نماذج منشورة: " + contentToAdd.length + " محتوى و" + mediaToAdd.length + " صورة تجريبية");
      } catch { /* Demo data remains saved even if activity logging is unavailable. */ }
      setMessage("تمت إضافة " + contentToAdd.length + " نموذج محتوى و" + mediaToAdd.length + " صورة. جميع النماذج منشورة وتظهر في الموقع العام.");
      setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? "تعذرت إضافة النماذج: " + error.message : "تعذرت إضافة النماذج التجريبية.");
      setMessageTone("error");
    } finally {
      setDemoBusy(false);
    }
  }

  async function removeDemoLibrary() {
    if (!db || demoBusy) return;
    if (!window.confirm("سيتم حذف جميع سجلات النماذج التجريبية التي أضافتها هذه الأداة من المحتوى ومكتبة الوسائط. لن تُحذف أي سجلات أخرى. متابعة؟")) return;
    setDemoBusy(true);
    setMessage("");
    try {
      const [contentSnapshot, mediaSnapshot] = await Promise.all([
        getDocs(query(collection(db, "content"), where("demoBatchId", "==", DEMO_BATCH_ID))),
        getDocs(query(collection(db, "media"), where("demoBatchId", "==", DEMO_BATCH_ID))),
      ]);
      const batch = writeBatch(db);
      contentSnapshot.docs.forEach((item) => batch.delete(item.ref));
      mediaSnapshot.docs.forEach((item) => batch.delete(item.ref));
      await batch.commit();
      try {
        await logAdminActivity("demo_content_removed", "content", DEMO_BATCH_ID,
          "حذف النماذج التجريبية: " + contentSnapshot.size + " محتوى و" + mediaSnapshot.size + " صورة");
      } catch { /* Deletion remains complete even if activity logging is unavailable. */ }
      setMessage("تم حذف " + contentSnapshot.size + " نموذج محتوى و" + mediaSnapshot.size + " صورة تجريبية.");
      setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? "تعذر حذف النماذج: " + error.message : "تعذر حذف النماذج التجريبية.");
      setMessageTone("error");
    } finally {
      setDemoBusy(false);
    }
  }

  const typeCounts = CONTENT_TYPE_LABELS;
  return <div className="admin-page admin-content-page">
    <AdminPageHeading title="إدارة المحتوى" description="أنشئ المشاريع والأخبار والمقالات والإعلانات وفرص العمل من مساحة نشر واحدة.">
      <AdminButton onClick={openNew} icon="＋">إضافة محتوى جديد</AdminButton>
      <AdminButton variant="outline" onClick={seedDemoLibrary} loading={demoBusy} disabled={loading} icon="✦">إضافة أمثلة منشورة</AdminButton>
      <AdminButton variant="quiet" onClick={removeDemoLibrary} disabled={demoBusy} icon="×">حذف الأمثلة</AdminButton>
    </AdminPageHeading>
    <div className="admin-content-filters">
      <button type="button" className={typeFilter === "all" ? "is-active" : ""} onClick={() => setTypeFilter("all")}>الكل <small>{items.length}</small></button>
      {(Object.keys(typeCounts) as ContentType[]).map((type) => <button type="button" key={type}
        className={typeFilter === type ? "is-active" : ""} onClick={() => setTypeFilter(type)}>
        {typeCounts[type].ar}<small>{items.filter((item) => item.contentType === type).length}</small>
      </button>)}
    </div>
    <div className="admin-toolbar admin-content-toolbar">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="ابحث بالعنوان أو التصنيف أو الوسوم..." label="بحث في المحتوى"/>
      <AdminSelect className="admin-filter-select" value={statusFilter} onChange={setStatusFilter} ariaLabel="تصفية المحتوى حسب الحالة"
        placeholder="كل الحالات" options={[{value:"all",label:"كل الحالات"},{value:"published",label:"منشور"},{value:"draft",label:"مسودة"},{value:"archived",label:"مؤرشف"}]}/>
      <span className="admin-result-count">{visibleItems.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} عنصر</span>
    </div>
    {loading ? <AdminLoadingState>جارٍ تحميل المحتوى...</AdminLoadingState> :
      items.length === 0 ? <AdminEmptyState marker="01" title="ابدأ بنشر أول تحديث" description="أنشئ خبراً أو مشروعاً أو مقالاً أو إعلاناً أو فرصة عمل. سيظهر المحتوى المنشور في الموقع تلقائياً."
        action={<AdminButton onClick={openNew} icon="＋">إنشاء أول محتوى</AdminButton>}/> :
      visibleItems.length === 0 ? <AdminEmptyState marker="02" title="لا توجد نتائج مطابقة" description="غيّر عبارة البحث أو نوع المحتوى أو حالة النشر."
        action={<AdminButton variant="outline" onClick={() => { setSearch(""); setTypeFilter("all"); setStatusFilter("all"); }}>مسح التصفية</AdminButton>}/> :
      <div className="admin-content-grid">{visibleItems.map((item) => <article className="admin-content-card" key={item.source + ":" + item.id}>
        <div className="admin-content-card-image">
          {item.coverImageUrl ? <img src={item.coverImageUrl} alt={item.coverImageAltAr || item.titleAr} loading="lazy" decoding="async"/> :
            <div className="admin-content-no-image"><span>DMC</span><small>{CONTENT_TYPE_LABELS[item.contentType].ar}</small></div>}
          <AdminStatusPill status={item.status} label={statusLabels[item.status]}/>
          {item.featured && <span className="admin-content-featured">مميز</span>}
        </div>
        <div className="admin-content-card-body">
          <div className="admin-content-card-meta"><span>{CONTENT_TYPE_LABELS[item.contentType].ar}</span><time>{formatAdminDate(item.updatedAt)}</time></div>
          <h2>{item.titleAr || "محتوى بدون عنوان"}</h2><p dir="ltr">{item.titleFr || "Sans titre"}</p>
          {item.tags.length > 0 && <div className="admin-content-card-tags">{item.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div>}
          <div className="admin-content-card-footer"><small>{item.source === "projects" ? "مشروع سابق" : item.publishedAt ? "تاريخ النشر: " + item.publishedAt : "لم يحدد تاريخ النشر"}</small>
            <div><button type="button" onClick={() => openEdit(item)}>تعديل</button>
              {item.status !== "archived" && <button type="button" onClick={() => archive(item)}>أرشفة</button>}</div>
          </div>
        </div>
      </article>)}</div>}

    {(modalOpen || modalClosing) && <AdminModal className="admin-content-editor-modal" title={editing ? "تعديل المحتوى" : "إنشاء محتوى جديد"}
      headerAccessory={
        <div className="admin-content-header-tools">
          <span className="admin-content-mode-label">{advancedMode ? "الإعدادات المتقدمة" : "وضع الكتابة"}</span>
          <button type="button" className="admin-content-mode-switch"
            onClick={() => setAdvancedMode((current) => !current)} aria-pressed={advancedMode}
            aria-label={advancedMode ? "العودة إلى وضع الكتابة" : "فتح الإعدادات المتقدمة"}>
            {advancedMode ? "كتابة" : "متقدم"}
          </button>
        </div>
      }
      onClose={closeEditor} closing={modalClosing} preventClose={busy || uploading || modalClosing}>
      <form className="admin-editor-form admin-content-editor-form" noValidate onSubmit={save}
        onKeyDown={(event) => {
          if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
            event.preventDefault();
            event.currentTarget.requestSubmit();
          }
        }}>
        <div className="admin-content-workspace" data-active-panel={mobileWorkspaceTab}>
          <div className="admin-content-mobile-tabs" role="group" aria-label="عرض مساحة التحرير">
            <button type="button" aria-pressed={mobileWorkspaceTab === "editor"}
              onClick={() => setMobileWorkspaceTab("editor")}>الكتابة</button>
            <button type="button" aria-pressed={mobileWorkspaceTab === "preview"}
              onClick={() => setMobileWorkspaceTab("preview")}>المعاينة</button>
          </div>
          <aside className="admin-content-preview-panel" aria-label="معاينة المقال مباشرة">
            <div className="admin-content-preview-toolbar">
              <div className="admin-content-preview-heading">
                <strong>معاينة مباشرة</strong>
                <span><i aria-hidden="true"/> تتحدّث تلقائياً</span>
              </div>
              <div className="admin-content-preview-languages" role="group" aria-label="لغة المعاينة">
                <button type="button" aria-pressed={previewLanguage === "ar"}
                  onClick={() => setPreviewLanguage("ar")}>العربية</button>
                <button type="button" aria-pressed={previewLanguage === "fr"}
                  onClick={() => setPreviewLanguage("fr")}>Français</button>
              </div>
            </div>
            <div className="admin-content-preview-viewport">
              <ContentArticleView item={previewItem} lang={previewLanguage}
                quoteLabel={content[previewLanguage].common.quote} preview/>
            </div>
          </aside>
          <div className="admin-content-editor-scroll">
          {!advancedMode && <div className="admin-content-quick-editor">
            <div className="admin-content-quick-headline">
              <AdminField label="العنوان الرئيسي" htmlFor="quick-content-title" required>
                <input id="quick-content-title" className={validationErrors.title ? "is-invalid" : ""} aria-invalid={validationErrors.title || undefined}
                  maxLength={150} value={form.titleAr}
                  onChange={(event) => change("titleAr", event.target.value)} placeholder="اكتب عنوان المقال"/>
                <CharacterCount value={form.titleAr} max={150}/>
              </AdminField>
            </div>

            <section className="admin-content-quick-cover">
              <div className="admin-content-quick-section-heading">
                <strong>الصورة الرئيسية</strong>
                <span>اختيارية · تظهر في واجهة المقال وبطاقات المحتوى</span>
              </div>
              <div className="admin-content-quick-cover-row">
                {form.coverImageUrl ? <img src={form.coverImageUrl} alt={form.coverImageAltAr || "معاينة الصورة الرئيسية"}
                  onError={(event) => { event.currentTarget.dataset.imageError = "true"; }}/> :
                  <div className="admin-content-quick-cover-empty"><span>＋</span><small>أضف صورة رئيسية</small></div>}
                <div className="admin-content-quick-cover-fields">
                  <AdminField label="رابط الصورة" htmlFor="quick-cover-url">
                    <input id="quick-cover-url" type="url" value={form.coverImageUrl}
                      onChange={(event) => change("coverImageUrl", event.target.value)} placeholder="https://..."/>
                  </AdminField>
                  <label className={"admin-upload-button" + (!isCloudinaryConfigured || uploading ? " is-disabled" : "")}>
                    {uploading ? "جارٍ رفع الصورة..." : "رفع صورة من الجهاز"}
                    <input type="file" accept="image/jpeg,image/png,image/webp,image/avif"
                      disabled={uploading || !isCloudinaryConfigured} onChange={uploadCover}/>
                  </label>
                  {form.coverImageUrl && <AdminButton type="button" variant="quiet" onClick={() => change("coverImageUrl", "")}>إزالة الصورة</AdminButton>}
                  <AdminField label="وصف الصورة" htmlFor="quick-cover-alt">
                    <input id="quick-cover-alt" maxLength={180} value={form.coverImageAltAr}
                      onChange={(event) => change("coverImageAltAr", event.target.value)} placeholder="وصف موجز للصورة"/>
                  </AdminField>
                </div>
              </div>
            </section>

            <section id="quick-content-body" tabIndex={-1}
              className={"admin-content-quick-body" + (validationErrors.body ? " is-invalid" : "")}
              aria-invalid={validationErrors.body || undefined}>
              <div className="admin-content-quick-section-heading">
                <strong>متن المقال</strong>
                <span>{form.blocks.filter((block) => block.type === "heading" || block.type === "paragraph" || block.type === "image").length.toLocaleString("ar-DZ")} عناصر</span>
              </div>
              <div className="admin-content-quick-block-list">
                {form.blocks.map((block, index) => ({ block, index }))
                  .filter(({ block }) => block.type === "heading" || block.type === "paragraph" || block.type === "image")
                  .map(({ block, index }, visibleIndex) => <section className="admin-content-quick-block" key={block.id}>
                    <div className="admin-content-quick-block-toolbar">
                      <strong>{block.type === "heading" ? "عنوان فرعي" : block.type === "image" ? "صورة" : "فقرة"}</strong>
                      <div>
                        <button type="button" disabled={index === 0} onClick={() => moveBlock(index, -1)} aria-label="تحريك العنصر للأعلى">↑</button>
                        <button type="button" disabled={index === form.blocks.length - 1} onClick={() => moveBlock(index, 1)} aria-label="تحريك العنصر للأسفل">↓</button>
                        <button type="button" onClick={() => duplicateBlock(index)} aria-label="نسخ العنصر">⧉</button>
                        <button type="button" className="is-remove" onClick={() => removeBlock(index)} aria-label="حذف العنصر">×</button>
                      </div>
                    </div>
                    {block.type === "image" ? <div className="admin-content-quick-image">
                      {block.imageUrl && <img src={block.imageUrl} alt={block.imageAltAr || "معاينة صورة المقال"}/>}
                      <div className="admin-content-quick-image-fields">
                        <AdminField label="رابط الصورة" htmlFor={"quick-image-url-" + block.id}>
                          <input id={"quick-image-url-" + block.id} type="url" value={block.imageUrl || ""}
                            onChange={(event) => updateBlock(index, { imageUrl: event.target.value })} placeholder="https://..."/>
                        </AdminField>
                        <label className={"admin-upload-button" + (!isCloudinaryConfigured || uploading ? " is-disabled" : "")}>
                          {uploading ? "جارٍ رفع الصورة..." : "رفع صورة"}
                          <input type="file" accept="image/jpeg,image/png,image/webp,image/avif"
                            disabled={uploading || !isCloudinaryConfigured} onChange={(event) => uploadBlockImage(index, event)}/>
                        </label>
                        <AdminField label="وصف الصورة" htmlFor={"quick-image-alt-" + block.id}>
                          <input id={"quick-image-alt-" + block.id} maxLength={180} value={block.imageAltAr || ""}
                            onChange={(event) => updateBlock(index, { imageAltAr: event.target.value })} placeholder="وصف موجز للصورة"/>
                        </AdminField>
                        <AdminField label="تعليق الصورة" htmlFor={"quick-image-caption-" + block.id}>
                          <input id={"quick-image-caption-" + block.id} maxLength={220} value={block.captionAr || ""}
                            onChange={(event) => updateBlock(index, { captionAr: event.target.value })} placeholder="تعليق اختياري أسفل الصورة"/>
                        </AdminField>
                      </div>
                    </div> : <AdminField label={block.type === "heading" ? "العنوان الفرعي" : "نص الفقرة"}
                      htmlFor={"quick-text-" + block.id}>
                      <textarea id={"quick-text-" + block.id} rows={block.type === "heading" ? 2 : 5}
                        value={block.textAr || ""} onChange={(event) => updateBlock(index, { textAr: event.target.value })}
                        placeholder={block.type === "heading" ? "عنوان يوضح الفكرة التالية" : "اكتب فقرتك هنا..."}/>
                    </AdminField>}
                    <span className="admin-content-quick-block-index">{String(visibleIndex + 1).padStart(2, "0")}</span>
                  </section>)}
                {form.blocks.every((block) => block.type !== "heading" && block.type !== "paragraph" && block.type !== "image") &&
                  <div className="admin-content-quick-empty">ابدأ بإضافة فقرة أو عنوان فرعي أو صورة لبناء المقال.</div>}
              </div>
              <div className="admin-content-quick-add">
                <span>إضافة إلى المقال</span>
                <button type="button" onClick={() => addQuickBlock("heading")}>＋ عنوان فرعي</button>
                <button type="button" onClick={() => addQuickBlock("paragraph")}>＋ فقرة نصية</button>
                <button type="button" onClick={() => addQuickBlock("image")}>＋ صورة</button>
              </div>
              {form.blocks.some((block) => block.type !== "heading" && block.type !== "paragraph" && block.type !== "image") &&
                <p className="admin-content-quick-preserved">هناك {form.blocks.filter((block) => block.type !== "heading" && block.type !== "paragraph" && block.type !== "image").length.toLocaleString("ar-DZ")} عناصر متقدمة محفوظة دون تغيير. افتح الإعدادات المتقدمة لتحريرها.</p>}
            </section>
          </div>}

          {advancedMode && <>
            <div className="admin-content-editor-welcome">
            <div>
              <span className="admin-content-editor-kicker">{editing ? "مساحة تحرير المحتوى" : "مساحة إنشاء المحتوى"}</span>
              <h3>{editing ? "راجع المحتوى وحدّثه" : "لنبدأ بتجهيز المحتوى"}</h3>
              <p>الحقول العربية هي الأساس. كل حقول الفرنسية اختيارية ولا تمنع الحفظ أو النشر.</p>
            </div>
            <div className="admin-content-editor-summary">
              <span className={"admin-content-editor-status-dot is-" + form.status}/>
              <strong>{statusLabels[form.status]}</strong>
              <small>{form.blocks.length.toLocaleString("ar-DZ")} قسم</small>
            </div>
          </div>

          <section className="admin-content-editor-section" id="content-section-basics">
            <div className="admin-content-section-heading">
              <span>01</span><div><h3>هوية المحتوى</h3><p>حدد نوع المادة وحالتها ومعلومات تنظيمها داخل الموقع.</p></div>
            </div>
            <div className="admin-form-grid admin-content-form-grid">
              <AdminField label="نوع المحتوى" htmlFor="content-type" required hint="اختر النوع الأقرب لطبيعة المادة.">
                <AdminSelect id="content-type" value={form.contentType} onChange={(value) => change("contentType", value as ContentType)} options={typeOptions} placeholder="اختر نوع المحتوى" ariaLabel="نوع المحتوى"/>
              </AdminField>
              <AdminField label="حالة النشر" htmlFor="content-status" hint="المسودة لا تظهر للزوار.">
                <AdminSelect id="content-status" value={form.status} onChange={(value) => change("status", value as ContentStatus)}
                  options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]} placeholder="اختر حالة النشر" ariaLabel="حالة النشر"/>
              </AdminField>
              <AdminField label="التصنيف أو القسم" htmlFor="content-category" hint="مثال: خدمات التنظيف، أخبار الشركة، إدارة المرافق.">
                <input id="content-category" maxLength={80} value={form.category} onChange={(e) => change("category", e.target.value)} placeholder="اكتب اسم التصنيف"/>
              </AdminField>
              <AdminField label="تاريخ النشر" htmlFor="content-published-at" hint="يُستخدم في بطاقة المحتوى وصفحته.">
                <input id="content-published-at" type="date" value={form.publishedAt} onChange={(e) => change("publishedAt", e.target.value)}/>
              </AdminField>
              {(form.contentType === "project" || form.contentType === "job") && <AdminField label="الموقع" htmlFor="content-location" hint="المدينة أو الولاية أو نطاق العمل.">
                <input id="content-location" maxLength={140} value={form.location} onChange={(e) => change("location", e.target.value)} placeholder="مثال: الجزائر العاصمة"/>
              </AdminField>}
              {form.contentType === "project" && <AdminField label="تاريخ الإنجاز" htmlFor="content-completed-at">
                <input id="content-completed-at" type="date" value={form.completedAt} onChange={(e) => change("completedAt", e.target.value)}/>
              </AdminField>}
              {form.contentType === "job" && <AdminField label="آخر أجل للتقديم" htmlFor="content-expires-at" hint="بعد هذا التاريخ لن تظهر الفرصة ضمن الوظائف المنشورة.">
                <input id="content-expires-at" type="date" value={form.expiresAt} onChange={(e) => change("expiresAt", e.target.value)}/>
              </AdminField>}
              <AdminField label="ترتيب العرض" htmlFor="content-sort-order" hint="الأرقام الأصغر تظهر أولاً عند تساوي التاريخ.">
                <input id="content-sort-order" type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => change("sortOrder", Number(e.target.value))}/>
              </AdminField>
              <AdminField label="الوسوم" htmlFor="content-tags" hint="افصل بين الوسوم بفاصلة.">
                <input id="content-tags" maxLength={240} value={form.tags.join(", ")} onChange={(e) => change("tags", e.target.value.split(",").map((tag) => tag.trim()).filter(Boolean))} placeholder="DMC, الجزائر, التنظيف"/>
              </AdminField>
            </div>
            <div className="admin-content-slug-row">
              <AdminField label="الرابط المختصر" htmlFor="content-slug" hint="يُستخدم في رابط الصفحة. اتركه فارغاً لتوليده تلقائياً من العنوان العربي.">
                <input id="content-slug" maxLength={100} value={form.slug} onChange={(e) => change("slug", e.target.value)} placeholder={form.titleAr ? safeSlug(form.titleAr, form.contentType) : "dmc-company-update"}/>
              </AdminField>
              <div className="admin-content-slug-preview">
                <span>معاينة الرابط</span><code dir="ltr">/{form.slug.trim() ? safeSlug(form.slug, form.contentType) : (form.titleAr.trim() ? safeSlug(form.titleAr, form.contentType) : "رابط-المحتوى")}</code>
                {form.titleAr.trim() && !form.slug.trim() && <button type="button" onClick={() => change("slug", safeSlug(form.titleAr, form.contentType))}>استخدام الرابط المقترح</button>}
              </div>
            </div>
          </section>

          <section className="admin-content-editor-section" id="content-section-copy">
            <div className="admin-content-section-heading">
              <span>02</span><div><h3>العنوان والمقدمة</h3><p>اكتب النسخة العربية الأساسية. يمكنك ترك الفرنسية فارغة وإضافتها لاحقاً.</p></div>
            </div>
            <div className="admin-content-primary-fields">
              <AdminField label="العنوان بالعربية" htmlFor="content-title-ar" required hint="عنوان واضح ومباشر. هذا هو الحقل اللغوي الوحيد المطلوب.">
                <input id="content-title-ar" className={validationErrors.title ? "is-invalid" : ""} aria-invalid={validationErrors.title || undefined}
                  maxLength={150} value={form.titleAr} onChange={(e) => change("titleAr", e.target.value)} placeholder="اكتب عنوان المحتوى"/>
                <CharacterCount value={form.titleAr} max={150}/>
              </AdminField>
              <AdminField label="عنوان تمهيدي بالعربية" htmlFor="content-subtitle-ar" hint="سطر قصير يضيف سياقاً أو يوضح فكرة العنوان.">
                <input id="content-subtitle-ar" maxLength={220} value={form.subtitleAr} onChange={(e) => change("subtitleAr", e.target.value)} placeholder="عنوان فرعي اختياري"/>
                <CharacterCount value={form.subtitleAr} max={220}/>
              </AdminField>
              <AdminField label="الملخص بالعربية" htmlFor="content-summary-ar" hint="يظهر في بطاقات المستجدات ويساعد الزائر على فهم المحتوى سريعاً.">
                <textarea id="content-summary-ar" rows={4} maxLength={420} value={form.summaryAr} onChange={(e) => change("summaryAr", e.target.value)} placeholder="اكتب ملخصاً موجزاً ومفيداً..."/>
                <CharacterCount value={form.summaryAr} max={420}/>
              </AdminField>
            </div>
            <details className="admin-content-optional-translation" open={Boolean(form.titleFr || form.subtitleFr || form.summaryFr)}>
              <summary><span><strong>النسخة الفرنسية</strong><small>اختيارية بالكامل — يمكن إضافتها أو ترجمتها آلياً لاحقاً.</small></span><em>إظهار / إخفاء</em></summary>
              <div className="admin-content-translation-grid">
                <AdminField label="العنوان بالفرنسية" htmlFor="content-title-fr"><input id="content-title-fr" maxLength={150} value={form.titleFr} onChange={(e) => change("titleFr", e.target.value)} placeholder="Titre français (facultatif)"/></AdminField>
                <AdminField label="Sous-titre en français" htmlFor="content-subtitle-fr"><input id="content-subtitle-fr" maxLength={220} value={form.subtitleFr} onChange={(e) => change("subtitleFr", e.target.value)} placeholder="Sous-titre facultatif"/></AdminField>
                <AdminField label="Résumé en français" htmlFor="content-summary-fr"><textarea id="content-summary-fr" rows={4} maxLength={420} value={form.summaryFr} onChange={(e) => change("summaryFr", e.target.value)} placeholder="Résumé facultatif..."/></AdminField>
              </div>
            </details>
          </section>

          <section className="admin-content-editor-section" id="content-section-cover">
            <div className="admin-content-section-heading">
              <span>03</span><div><h3>صورة الغلاف</h3><p>الصورة الرئيسية التي تظهر في بطاقة المحتوى ورأس صفحته.</p></div>
            </div>
            <div className="admin-content-cover-workspace">
              <div className="admin-content-cover-preview">
                {form.coverImageUrl ? <img src={form.coverImageUrl} alt={form.coverImageAltAr || "معاينة صورة الغلاف"} onError={(event) => { event.currentTarget.dataset.imageError = "true"; }}/> :
                  <div className="admin-content-cover-empty"><span> DMC </span><strong>لا توجد صورة غلاف</strong><small>يمكنك رفع صورة أو لصق رابط مباشر.</small></div>}
              </div>
              <div className="admin-content-cover-controls">
                <label className={"admin-upload-button" + (!isCloudinaryConfigured || uploading ? " is-disabled" : "")}>
                  {uploading ? "جارٍ رفع الصورة..." : form.coverImageUrl ? "استبدال صورة الغلاف" : "رفع صورة الغلاف"}
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadCover}/>
                </label>
                <AdminField label="أو الصق رابط الصورة" htmlFor="content-cover-url" hint="استخدم رابط HTTPS مباشر لصورة يمكن عرضها علناً.">
                  <input id="content-cover-url" type="url" value={form.coverImageUrl} onChange={(e) => change("coverImageUrl", e.target.value)} placeholder="https://example.com/image.jpg"/>
                </AdminField>
                {form.coverImageUrl && <AdminButton variant="quiet" type="button" onClick={() => change("coverImageUrl", "")}>إزالة صورة الغلاف</AdminButton>}
                <p className="admin-content-upload-note">{isCloudinaryConfigured ? "JPG أو PNG أو WebP أو AVIF · الحد الأقصى 8 ميغابايت." : "رفع الصور غير مهيأ حالياً؛ يمكنك لصق رابط صورة بدلاً من ذلك."}</p>
              </div>
            </div>
            {form.coverImageUrl && <div className="admin-form-grid admin-content-form-grid">
              <AdminField label="النص البديل للصورة بالعربية" htmlFor="content-cover-alt-ar" hint="وصف موجز لما يظهر فعلياً في الصورة.">
                <input id="content-cover-alt-ar" maxLength={180} value={form.coverImageAltAr} onChange={(e) => change("coverImageAltAr", e.target.value)} placeholder="مثال: مدخل مبنى حديث"/>
              </AdminField>
              <details className="admin-content-inline-translation" open={Boolean(form.coverImageAltFr)}>
                <summary>الوصف الفرنسي اختياري</summary>
                <AdminField label="Texte alternatif en français" htmlFor="content-cover-alt-fr">
                  <input id="content-cover-alt-fr" maxLength={180} value={form.coverImageAltFr} onChange={(e) => change("coverImageAltFr", e.target.value)} placeholder="Description de l'image (facultatif)"/>
                </AdminField>
              </details>
            </div>}
          </section>

          <section className={"admin-content-editor-section" + (validationErrors.body ? " is-invalid" : "")}
            id="content-section-body" aria-invalid={validationErrors.body || undefined} tabIndex={-1}>
            <div className="admin-content-section-heading">
              <span>04</span><div><h3>بناء المحتوى والأقسام</h3><p>أضف النصوص والصور والقوائم والاقتباسات، ثم رتّبها كما تريد أن تظهر للزائر.</p></div>
              <span className="admin-content-block-count">{form.blocks.length.toLocaleString("ar-DZ")} قسم</span>
            </div>
            <div className="admin-content-block-toolbar">
              <AdminField label="نوع القسم الجديد" htmlFor="content-new-block-type">
                <AdminSelect id="content-new-block-type" value={newBlockType} onChange={(value) => setNewBlockType(value as ContentBlockType)} options={blockOptions} placeholder="اختر نوع القسم" ariaLabel="نوع القسم الجديد"/>
              </AdminField>
              <AdminButton type="button" variant="outline" onClick={addBlock} icon="＋">إضافة القسم</AdminButton>
            </div>
            <div className="admin-content-block-shortcuts">
              <span>إضافة سريعة:</span>
              {(["paragraph","heading","image","list","quote","callout","divider"] as ContentBlockType[]).map((type) =>
                <button type="button" key={type} onClick={() => {
                  const block: ContentBlock = { id:blockId(), type };
                  if (type === "list") { block.itemsAr=[]; block.itemsFr=[]; }
                  setForm((current) => ({...current,blocks:[...current.blocks,block]}));
                  setFormDirty(true);
                }}>{blockLabels[type]} <i>＋</i></button>
              )}
            </div>
            {form.blocks.length === 0 ? <div className="admin-block-empty">
              <strong>لم تضف أي أقسام بعد</strong><span>ابدأ بفقرة نصية، ثم أضف عناوين أو صوراً أو قوائم لتنظيم الصفحة.</span>
            </div> :
              <div className="admin-content-block-list">{form.blocks.map((block, index) => <section className="admin-content-block-editor" key={block.id}>
                <div className="admin-content-block-heading">
                  <div className="admin-content-block-title"><span>{String(index + 1).padStart(2,"0")}</span><div><strong>{blockLabels[block.type]}</strong><small>{block.type === "image" ? "وسائط مرئية" : block.type === "divider" ? "فاصل بين الأقسام" : "محتوى نصي"}</small></div></div>
                  <div className="admin-content-block-actions">
                    <button type="button" disabled={index === 0} onClick={() => moveBlock(index,-1)} aria-label="تحريك القسم للأعلى" title="تحريك للأعلى">↑</button>
                    <button type="button" disabled={index === form.blocks.length - 1} onClick={() => moveBlock(index,1)} aria-label="تحريك القسم للأسفل" title="تحريك للأسفل">↓</button>
                    <button type="button" onClick={() => duplicateBlock(index)} aria-label="نسخ القسم" title="نسخ القسم">⧉</button>
                    <button type="button" className="is-remove" onClick={() => removeBlock(index)} aria-label="حذف القسم" title="حذف القسم">×</button>
                  </div>
                </div>
                <div className="admin-content-block-editor-body">
                  {block.type === "image" ? <>
                    <div className="admin-content-block-image-row">
                      <AdminField label="رابط الصورة" htmlFor={"content-block-image-" + block.id}>
                        <input id={"content-block-image-" + block.id} type="url" value={block.imageUrl || ""} onChange={(e) => updateBlock(index,{imageUrl:e.target.value})} placeholder="https://example.com/image.jpg"/>
                      </AdminField>
                      <label className={"admin-upload-button" + (!isCloudinaryConfigured || uploading ? " is-disabled" : "")}>رفع صورة من الجهاز
                        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={(e) => uploadBlockImage(index,e)}/>
                      </label>
                    </div>
                    {block.imageUrl && <img className="admin-content-block-image-preview" src={block.imageUrl} alt={block.imageAltAr || "معاينة صورة القسم"}/>}
                    <div className="admin-form-grid admin-content-block-grid">
                      <AdminField label="وصف الصورة بالعربية" htmlFor={"content-block-alt-ar-" + block.id}>
                        <input id={"content-block-alt-ar-" + block.id} value={block.imageAltAr || ""} onChange={(e) => updateBlock(index,{imageAltAr:e.target.value})} placeholder="وصف ما يظهر في الصورة"/>
                      </AdminField>
                      <AdminField label="تعليق الصورة بالعربية" htmlFor={"content-block-caption-ar-" + block.id}>
                        <input id={"content-block-caption-ar-" + block.id} value={block.captionAr || ""} onChange={(e) => updateBlock(index,{captionAr:e.target.value})} placeholder="تعليق يظهر أسفل الصورة"/>
                      </AdminField>
                    </div>
                    <details className="admin-content-optional-translation" open={Boolean(block.imageAltFr || block.captionFr)}>
                      <summary><span><strong>بيانات الصورة بالفرنسية</strong><small>اختيارية ويمكن إضافتها لاحقاً.</small></span><em>إظهار / إخفاء</em></summary>
                      <div className="admin-content-translation-grid">
                        <AdminField label="Description de l'image" htmlFor={"content-block-alt-fr-" + block.id}>
                          <input id={"content-block-alt-fr-" + block.id} value={block.imageAltFr || ""} onChange={(e) => updateBlock(index,{imageAltFr:e.target.value})}/>
                        </AdminField>
                        <AdminField label="Légende de l'image" htmlFor={"content-block-caption-fr-" + block.id}>
                          <input id={"content-block-caption-fr-" + block.id} value={block.captionFr || ""} onChange={(e) => updateBlock(index,{captionFr:e.target.value})}/>
                        </AdminField>
                      </div>
                    </details>
                  </> : block.type === "list" ? <>
                    <AdminField label="عناصر القائمة بالعربية" htmlFor={"content-block-list-ar-" + block.id} hint="اكتب كل عنصر في سطر مستقل.">
                      <textarea id={"content-block-list-ar-" + block.id} rows={4} value={(block.itemsAr || []).join("\n")} onChange={(e) => updateBlock(index,{itemsAr:e.target.value.split("\n")})} placeholder={"العنصر الأول\nالعنصر الثاني\nالعنصر الثالث"}/>
                    </AdminField>
                    <details className="admin-content-optional-translation" open={Boolean(block.itemsFr?.some(Boolean))}>
                      <summary><span><strong>القائمة بالفرنسية</strong><small>اختيارية بالكامل.</small></span><em>إظهار / إخفاء</em></summary>
                      <AdminField label="Éléments en français" htmlFor={"content-block-list-fr-" + block.id}>
                        <textarea id={"content-block-list-fr-" + block.id} rows={4} value={(block.itemsFr || []).join("\n")} onChange={(e) => updateBlock(index,{itemsFr:e.target.value.split("\n")})} placeholder="Un élément par ligne"/>
                      </AdminField>
                    </details>
                  </> : block.type === "divider" ? <div className="admin-content-divider-preview"><span/><small>سيظهر فاصل رفيع بين هذا القسم والقسم التالي.</small></div> : <>
                    <AdminField label={block.type === "heading" ? "العنوان الفرعي بالعربية" : block.type === "quote" ? "نص الاقتباس بالعربية" : "النص بالعربية"}
                      htmlFor={"content-block-ar-" + block.id} hint={block.type === "paragraph" ? "يمكن استخدام فقرات متعددة لبناء نص مريح للقراءة." : undefined}>
                      <textarea id={"content-block-ar-" + block.id} rows={block.type === "heading" ? 2 : 4} value={block.textAr || ""} onChange={(e) => updateBlock(index,{textAr:e.target.value})}
                        placeholder={block.type === "heading" ? "عنوان يوضح الفكرة التالية" : block.type === "quote" ? "اكتب الاقتباس هنا..." : block.type === "callout" ? "اكتب الملاحظة التي تريد إبرازها..." : "اكتب الفقرة هنا..."}/>
                    </AdminField>
                    <details className="admin-content-optional-translation" open={Boolean(block.textFr)}>
                      <summary><span><strong>النسخة الفرنسية لهذا القسم</strong><small>اختيارية — لا تؤثر على إمكانية النشر.</small></span><em>إظهار / إخفاء</em></summary>
                      <AdminField label={block.type === "heading" ? "Titre en français" : block.type === "quote" ? "Citation en français" : "Texte en français"}
                        htmlFor={"content-block-fr-" + block.id}>
                        <textarea id={"content-block-fr-" + block.id} rows={block.type === "heading" ? 2 : 4} value={block.textFr || ""} onChange={(e) => updateBlock(index,{textFr:e.target.value})}/>
                      </AdminField>
                    </details>
                  </>}
                </div>
              </section>)}</div>}
          </section>

          <section className="admin-content-editor-section" id="content-section-layout">
            <div className="admin-content-section-heading">
              <span>05</span><div><h3>شكل صفحة المحتوى</h3><p>تحكم في شكل رأس الصفحة وعرض القراءة والعناصر الإضافية.</p></div>
            </div>
            <div className="admin-content-choice-group">
              <strong>تصميم رأس الصفحة</strong>
              <div className="admin-content-choice-grid admin-content-layout-choices">
                {[
                  {value:"editorial",label:"تحريري",description:"عنوان وصورة أسفل النص",icon:"▤"},
                  {value:"immersive",label:"صورة ممتدة",description:"صورة خلف العنوان",icon:"▧"},
                  {value:"compact",label:"موجز",description:"رأس أصغر ومباشر",icon:"☰"},
                ].map((option) => <button type="button" key={option.value} className={form.heroLayout===option.value?"is-selected":""}
                  aria-pressed={form.heroLayout===option.value} onClick={() => change("heroLayout",option.value as ContentHeroLayout)}>
                  <i>{option.icon}</i><strong>{option.label}</strong><small>{option.description}</small>
                </button>)}
              </div>
            </div>
            <div className="admin-content-choice-group">
              <strong>عرض منطقة القراءة</strong>
              <div className="admin-content-choice-grid admin-content-width-choices">
                {[
                  {value:"narrow",label:"ضيّق",description:"للمقالات الطويلة"},
                  {value:"standard",label:"قياسي",description:"مناسب لمعظم المحتوى"},
                  {value:"wide",label:"عريض",description:"للصور والمحتوى الممتد"},
                ].map((option) => <button type="button" key={option.value} className={form.contentWidth===option.value?"is-selected":""}
                  aria-pressed={form.contentWidth===option.value} onClick={() => change("contentWidth",option.value as ContentWidth)}>
                  <span className={"admin-content-width-diagram is-" + option.value}><i/></span><strong>{option.label}</strong><small>{option.description}</small>
                </button>)}
              </div>
            </div>
            <div className="admin-content-toggles">
              <label><input type="checkbox" checked={form.showCoverImage} onChange={(e) => change("showCoverImage",e.target.checked)}/><span><strong>عرض صورة الغلاف</strong><small>إظهار الصورة أعلى صفحة المحتوى.</small></span></label>
              <label><input type="checkbox" checked={form.showPublishedDate} onChange={(e) => change("showPublishedDate",e.target.checked)}/><span><strong>عرض تاريخ النشر</strong><small>إظهار التاريخ بجانب التصنيف.</small></span></label>
              <label><input type="checkbox" checked={form.showAuthor} onChange={(e) => change("showAuthor",e.target.checked)}/><span><strong>عرض اسم الكاتب</strong><small>إظهار اسم الكاتب في رأس الصفحة.</small></span></label>
              <label><input type="checkbox" checked={form.featured} onChange={(e) => change("featured",e.target.checked)}/><span><strong>تثبيت ضمن المميز</strong><small>تقديم المحتوى في ترتيب المستجدات.</small></span></label>
            </div>
            <div className="admin-form-grid admin-content-form-grid admin-content-author-fields">
              <AdminField label="اسم الكاتب بالعربية" htmlFor="content-author-ar"><input id="content-author-ar" maxLength={100} value={form.authorAr} onChange={(e) => change("authorAr",e.target.value)} placeholder="اسم الكاتب أو الفريق"/></AdminField>
              <details className="admin-content-inline-translation" open={Boolean(form.authorFr)}>
                <summary>اسم الكاتب بالفرنسية اختياري</summary>
                <AdminField label="Nom de l'auteur" htmlFor="content-author-fr"><input id="content-author-fr" maxLength={100} value={form.authorFr} onChange={(e) => change("authorFr",e.target.value)}/></AdminField>
              </details>
            </div>
          </section>

          <section className="admin-content-editor-section" id="content-section-seo">
            <div className="admin-content-section-heading">
              <span>06</span><div><h3>الظهور في محركات البحث</h3><p>هذه الحقول اختيارية. عند تركها فارغة يُستخدم العنوان والملخص الأساسيان.</p></div>
            </div>
            <div className="admin-content-primary-fields admin-content-seo-fields">
              <AdminField label="عنوان SEO بالعربية" htmlFor="content-seo-title-ar" hint="يفضل عنواناً واضحاً ومختصراً لا يتجاوز 70 حرفاً.">
                <input id="content-seo-title-ar" maxLength={70} value={form.seoTitleAr} onChange={(e) => change("seoTitleAr",e.target.value)} placeholder="اتركه فارغاً لاستخدام عنوان المحتوى"/>
                <CharacterCount value={form.seoTitleAr} max={70}/>
              </AdminField>
              <AdminField label="وصف SEO بالعربية" htmlFor="content-seo-description-ar">
                <textarea id="content-seo-description-ar" rows={3} maxLength={170} value={form.seoDescriptionAr} onChange={(e) => change("seoDescriptionAr",e.target.value)} placeholder="وصف مختصر يظهر في نتائج البحث..."/>
                <CharacterCount value={form.seoDescriptionAr} max={170}/>
              </AdminField>
            </div>
            <details className="admin-content-optional-translation" open={Boolean(form.seoTitleFr || form.seoDescriptionFr)}>
              <summary><span><strong>بيانات SEO بالفرنسية</strong><small>اختيارية ويمكن توليدها لاحقاً ضمن الترجمة الآلية.</small></span><em>إظهار / إخفاء</em></summary>
              <div className="admin-content-translation-grid">
                <AdminField label="Titre SEO en français" htmlFor="content-seo-title-fr"><input id="content-seo-title-fr" maxLength={70} value={form.seoTitleFr} onChange={(e) => change("seoTitleFr",e.target.value)}/></AdminField>
                <AdminField label="Description SEO en français" htmlFor="content-seo-description-fr"><textarea id="content-seo-description-fr" rows={3} maxLength={170} value={form.seoDescriptionFr} onChange={(e) => change("seoDescriptionFr",e.target.value)}/></AdminField>
              </div>
            </details>
          </section>
          </>}
          </div>
        </div>

        <footer className="admin-content-editor-footer">
          <div className="admin-content-editor-footer-note">
            <div className="admin-content-validation-slot" aria-live="polite">
              {message && <AdminFeedback message={message} tone={messageTone}
                className={messageTone === "error" ? "admin-content-validation-note" : ""}/>}
            </div>
          </div>
          <div className="admin-content-editor-footer-actions">
            <div className="admin-modal-actions">
              <AdminButton type="button" variant="outline" onClick={() => closeEditor()} disabled={busy || uploading || modalClosing}>إلغاء</AdminButton>
              {advancedMode
                ? <AdminButton type="submit" loading={busy} loadingText="جارٍ حفظ المحتوى..." disabled={uploading || modalClosing} icon="↗">حفظ المحتوى</AdminButton>
                : <>
                    <AdminButton type="submit" name="quick-action" value="draft" variant="outline" disabled={uploading || modalClosing || busy}>حفظ كمسودة</AdminButton>
                    <AdminButton type="submit" name="quick-action" value="publish" loading={busy} loadingText="جارٍ النشر..." disabled={uploading || modalClosing} icon="↗">نشر المحتوى</AdminButton>
                  </>}
            </div>
            <small>اختصار الحفظ: Ctrl + S</small>
          </div>
        </footer>      </form>
    </AdminModal>}
  </div>;
}
