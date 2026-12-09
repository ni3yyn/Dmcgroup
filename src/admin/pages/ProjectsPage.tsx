import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, getDocs, onSnapshot, query, serverTimestamp, updateDoc, where, writeBatch } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { ContentBlock, ContentBlockType, ContentHeroLayout, ContentStatus, ContentType, ContentWidth, SiteContent } from "../../lib/contentModel";
import { CONTENT_TYPE_LABELS } from "../../lib/contentModel";
import { DEMO_BATCH_ID, DEMO_CONTENT_ITEMS, DEMO_MEDIA_ITEMS } from "../demoContent";
import { AdminButton, AdminEmptyState, AdminFeedback, AdminField, AdminLoadingState, AdminModal, AdminPageHeading, AdminSearchInput, AdminSelect, AdminStatusPill } from "../components";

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

function safeSlug(value: string, fallback: string) {
  const slug = value.trim().toLocaleLowerCase().normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return slug || fallback + "-" + Date.now().toString(36);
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

  function change<K extends keyof ContentDraft>(key: K, value: ContentDraft[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }
  function openNew() {
    setEditing(null);
    setForm({ ...emptyForm, publishedAt: today() });
    setNewBlockType("paragraph");
    setMessage("");
    setModalOpen(true);
  }
  function openEdit(item: SiteContent) {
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
    setModalOpen(true);
  }

  function addBlock() {
    const block: ContentBlock = { id: blockId(), type: newBlockType };
    if (newBlockType === "list") { block.itemsAr = []; block.itemsFr = []; }
    setForm((current) => ({ ...current, blocks: [...current.blocks, block] }));
  }
  function updateBlock(index: number, patch: Partial<ContentBlock>) {
    setForm((current) => ({ ...current, blocks: current.blocks.map((block, i) => i === index ? { ...block, ...patch } : block) }));
  }
  function moveBlock(index: number, direction: -1 | 1) {
    setForm((current) => {
      const next = [...current.blocks];
      const target = index + direction;
      if (target < 0 || target >= next.length) return current;
      [next[index], next[target]] = [next[target], next[index]];
      return { ...current, blocks: next };
    });
  }
  function removeBlock(index: number) {
    setForm((current) => ({ ...current, blocks: current.blocks.filter((_, i) => i !== index) }));
  }

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; event.target.value = "";
    if (!file) return;
    setUploading(true); setMessage("");
    try {
      const image = await uploadCloudinaryImage(file, "content");
      change("coverImageUrl", image.secureUrl);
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
    if (!form.titleAr.trim() || !form.titleFr.trim()) {
      setMessage("أضف العنوان باللغتين العربية والفرنسية."); setMessageTone("notice"); return;
    }
    if (form.status === "published" &&
      !(form.summaryAr.trim() || hasContent(form.blocks, "ar")) ||
      form.status === "published" && !(form.summaryFr.trim() || hasContent(form.blocks, "fr"))) {
      setMessage("قبل النشر، أضف ملخصاً أو محتوى فعلياً باللغتين."); setMessageTone("notice"); return;
    }
    const slug = safeSlug(form.slug || form.titleFr, form.contentType);
    const normalizedSlug = slug.toLocaleLowerCase("en-US");
    const duplicate = items.some((item) =>
      item.slug.toLocaleLowerCase("en-US") === normalizedSlug &&
      !(editing && item.id === editing.id && item.source === editing.source)
    );
    if (duplicate) { setMessage("هذا الرابط مستخدم في محتوى آخر. اختر رابطاً مختلفاً."); setMessageTone("error"); return; }
    setBusy(true); setMessage("");
    const publishedAt = form.status === "published" ? (form.publishedAt || today()) : form.publishedAt;
    const data = { ...form, slug, publishedAt, sortOrder: Number(form.sortOrder) || 0, updatedAt: serverTimestamp() };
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
      setModalOpen(false);
      setMessage(editing ? "تم تحديث المحتوى بنجاح." : "تمت إضافة المحتوى بنجاح.");
      setMessageTone("success");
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
    <AdminFeedback message="تنبيه: أمثلة المعاينة المنشورة ستكون ظاهرة للزوار. كل سجل موسوم بوضوح بأنه تجريبي، وروابط الصور مؤقتة ويمكن حذف المجموعة من هنا." tone="notice"/>
    {message && !modalOpen && <AdminFeedback message={message} tone={messageTone}/>}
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

    {modalOpen && <AdminModal className="admin-content-editor-modal" title={editing ? "تعديل المحتوى" : "إنشاء محتوى جديد"}
      description="تحكم في النصوص والتخطيط والوسائط، ثم احفظ كمسودة أو انشر مباشرة." onClose={() => setModalOpen(false)} preventClose={busy || uploading}>
      <form className="admin-editor-form admin-content-editor-form" onSubmit={save}>
        <div className="admin-form-section-title">التصنيف والحالة</div>
        <div className="admin-form-grid admin-content-form-grid">
          <AdminField label="نوع المحتوى" htmlFor="content-type" required><AdminSelect id="content-type" value={form.contentType}
            onChange={(value) => change("contentType", value as ContentType)} options={typeOptions} placeholder="اختر النوع" ariaLabel="نوع المحتوى"/></AdminField>
          <AdminField label="حالة النشر" htmlFor="content-status"><AdminSelect id="content-status" value={form.status}
            onChange={(value) => change("status", value as ContentStatus)} options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]} placeholder="اختر الحالة" ariaLabel="حالة النشر"/></AdminField>
          <AdminField label="الرابط المختصر" htmlFor="content-slug" hint="يظهر في رابط صفحة المحتوى، ويفضل أن يكون بأحرف لاتينية."><input id="content-slug" maxLength={100} value={form.slug} onChange={(e) => change("slug", e.target.value)} placeholder="dmc-company-update"/></AdminField>
          <AdminField label="التصنيف أو القسم" htmlFor="content-category"><input id="content-category" maxLength={80} value={form.category} onChange={(e) => change("category", e.target.value)} placeholder="مثال: أخبار الشركة"/></AdminField>
          <AdminField label="الوسوم" htmlFor="content-tags" hint="افصل بين الوسوم بفاصلة."><input id="content-tags" maxLength={240} value={form.tags.join(", ")} onChange={(e) => change("tags", e.target.value.split(",").map((tag) => tag.trim()).filter(Boolean))} placeholder="DMC, الجزائر, مشاريع"/></AdminField>
          <AdminField label="تاريخ النشر" htmlFor="content-published-at"><input id="content-published-at" type="date" value={form.publishedAt} onChange={(e) => change("publishedAt", e.target.value)}/></AdminField>
          {form.contentType === "job" && <AdminField label="آخر أجل للتقديم" htmlFor="content-expires-at"><input id="content-expires-at" type="date" value={form.expiresAt} onChange={(e) => change("expiresAt", e.target.value)}/></AdminField>}
          {(form.contentType === "project" || form.contentType === "job") && <AdminField label="الموقع" htmlFor="content-location"><input id="content-location" maxLength={140} value={form.location} onChange={(e) => change("location", e.target.value)} placeholder="المدينة أو الولاية"/></AdminField>}
          {form.contentType === "project" && <AdminField label="تاريخ الإنجاز" htmlFor="content-completed-at"><input id="content-completed-at" type="date" value={form.completedAt} onChange={(e) => change("completedAt", e.target.value)}/></AdminField>}
          <AdminField label="ترتيب العرض" htmlFor="content-sort-order"><input id="content-sort-order" type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => change("sortOrder", Number(e.target.value))}/></AdminField>
        </div>

        <div className="admin-form-section-title">العنوان والمقدمة · العربية والفرنسية</div>
        <div className="admin-form-grid">
          <AdminField label="العنوان بالعربية" htmlFor="content-title-ar" required><input id="content-title-ar" required maxLength={150} value={form.titleAr} onChange={(e) => change("titleAr", e.target.value)}/></AdminField>
          <AdminField label="العنوان بالفرنسية" htmlFor="content-title-fr" required><input id="content-title-fr" required maxLength={150} value={form.titleFr} onChange={(e) => change("titleFr", e.target.value)}/></AdminField>
          <AdminField label="عنوان تمهيدي بالعربية" htmlFor="content-subtitle-ar"><input id="content-subtitle-ar" maxLength={220} value={form.subtitleAr} onChange={(e) => change("subtitleAr", e.target.value)}/></AdminField>
          <AdminField label="Sous-titre en français" htmlFor="content-subtitle-fr"><input id="content-subtitle-fr" maxLength={220} value={form.subtitleFr} onChange={(e) => change("subtitleFr", e.target.value)}/></AdminField>
          <AdminField label="الملخص بالعربية" htmlFor="content-summary-ar"><textarea id="content-summary-ar" rows={3} maxLength={420} value={form.summaryAr} onChange={(e) => change("summaryAr", e.target.value)}/></AdminField>
          <AdminField label="Résumé en français" htmlFor="content-summary-fr"><textarea id="content-summary-fr" rows={3} maxLength={420} value={form.summaryFr} onChange={(e) => change("summaryFr", e.target.value)}/></AdminField>
        </div>

        <div className="admin-form-section-title">صورة الغلاف</div>
        <div className="admin-content-cover">
          {form.coverImageUrl && <img src={form.coverImageUrl} alt="معاينة صورة الغلاف"/>}
          <div><label className="admin-upload-button">{uploading ? "جارٍ الرفع..." : form.coverImageUrl ? "استبدال صورة الغلاف" : "رفع صورة الغلاف"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadCover}/></label>
            <small>{isCloudinaryConfigured ? "JPG / PNG / WebP / AVIF · حتى 8 ميغابايت" : "إعدادات Cloudinary غير مكتملة."}</small></div>
        </div>
        <div className="admin-form-grid">
          <AdminField label="النص البديل للصورة بالعربية" htmlFor="content-cover-alt-ar"><input id="content-cover-alt-ar" maxLength={180} value={form.coverImageAltAr} onChange={(e) => change("coverImageAltAr", e.target.value)}/></AdminField>
          <AdminField label="النص البديل للصورة بالفرنسية" htmlFor="content-cover-alt-fr"><input id="content-cover-alt-fr" maxLength={180} value={form.coverImageAltFr} onChange={(e) => change("coverImageAltFr", e.target.value)}/></AdminField>
        </div>

        <div className="admin-form-section-title">بناء المقال وترتيب أقسامه</div>
        <p className="admin-content-help">أضف الأقسام بالترتيب الذي تريد ظهوره للزائر. لكل نص نسخة عربية وأخرى فرنسية، ويمكن تحريك الأقسام بعد إضافتها.</p>
        <div className="admin-block-add-row">
          <AdminSelect value={newBlockType} onChange={(value) => setNewBlockType(value as ContentBlockType)} options={blockOptions} placeholder="نوع القسم" ariaLabel="نوع قسم المقال"/>
          <AdminButton type="button" variant="outline" onClick={addBlock} icon="＋">إضافة قسم</AdminButton>
        </div>
        {form.blocks.length === 0 ? <div className="admin-block-empty">لم تضف أقساماً بعد. أضف فقرة أو عنواناً أو صورة لبدء بناء المقال.</div> :
          <div className="admin-content-block-list">{form.blocks.map((block, index) => <section className="admin-content-block-editor" key={block.id}>
            <div className="admin-content-block-heading"><strong>{String(index + 1).padStart(2, "0")} · {blockLabels[block.type]}</strong>
              <div><button type="button" disabled={index === 0} onClick={() => moveBlock(index, -1)} aria-label="تحريك القسم للأعلى">↑</button>
                <button type="button" disabled={index === form.blocks.length - 1} onClick={() => moveBlock(index, 1)} aria-label="تحريك القسم للأسفل">↓</button>
                <button type="button" className="is-remove" onClick={() => removeBlock(index)} aria-label="حذف القسم">×</button></div>
            </div>
            <div className="admin-form-grid admin-content-block-grid">
              <AdminField label="نوع القسم" htmlFor={"content-block-type-" + block.id}>
                <AdminSelect id={"content-block-type-" + block.id} value={block.type} onChange={(value) => updateBlock(index, { type: value as ContentBlockType })}
                  options={blockOptions} placeholder="نوع القسم" ariaLabel="نوع قسم المحتوى"/>
              </AdminField>
              {block.type === "image" ? <>
                <AdminField label="رابط الصورة" htmlFor={"content-block-image-" + block.id}><input id={"content-block-image-" + block.id} value={block.imageUrl || ""} onChange={(e) => updateBlock(index, { imageUrl: e.target.value })} placeholder="https://..."/></AdminField>
                <div className="admin-content-inline-upload"><label className="admin-upload-button">رفع صورة داخل المقال
                  <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={(e) => uploadBlockImage(index, e)}/></label>
                  {block.imageUrl && <img src={block.imageUrl} alt="معاينة الصورة داخل المقال"/>}</div>
                <AdminField label="وصف الصورة بالعربية" htmlFor={"content-block-alt-ar-" + block.id}><input id={"content-block-alt-ar-" + block.id} value={block.imageAltAr || ""} onChange={(e) => updateBlock(index, { imageAltAr: e.target.value })}/></AdminField>
                <AdminField label="Description de l'image" htmlFor={"content-block-alt-fr-" + block.id}><input id={"content-block-alt-fr-" + block.id} value={block.imageAltFr || ""} onChange={(e) => updateBlock(index, { imageAltFr: e.target.value })}/></AdminField>
                <AdminField label="تعليق الصورة بالعربية" htmlFor={"content-block-caption-ar-" + block.id}><input id={"content-block-caption-ar-" + block.id} value={block.captionAr || ""} onChange={(e) => updateBlock(index, { captionAr: e.target.value })}/></AdminField>
                <AdminField label="Légende de l'image" htmlFor={"content-block-caption-fr-" + block.id}><input id={"content-block-caption-fr-" + block.id} value={block.captionFr || ""} onChange={(e) => updateBlock(index, { captionFr: e.target.value })}/></AdminField>
              </> : block.type === "list" ? <>
                <AdminField label="العناصر بالعربية · كل عنصر في سطر" htmlFor={"content-block-list-ar-" + block.id}><textarea id={"content-block-list-ar-" + block.id} rows={4} value={(block.itemsAr || []).join("\n")} onChange={(e) => updateBlock(index, { itemsAr: e.target.value.split("\n") })}/></AdminField>
                <AdminField label="Éléments en français · un par ligne" htmlFor={"content-block-list-fr-" + block.id}><textarea id={"content-block-list-fr-" + block.id} rows={4} value={(block.itemsFr || []).join("\n")} onChange={(e) => updateBlock(index, { itemsFr: e.target.value.split("\n") })}/></AdminField>
              </> : block.type === "divider" ? <p className="admin-content-help">سيظهر فاصل بصري بسيط بين الأقسام.</p> : <>
                <AdminField label={block.type === "heading" ? "العنوان بالعربية" : block.type === "quote" ? "الاقتباس بالعربية" : "النص بالعربية"}
                  htmlFor={"content-block-ar-" + block.id}><textarea id={"content-block-ar-" + block.id} rows={block.type === "heading" ? 2 : 4} value={block.textAr || ""} onChange={(e) => updateBlock(index, { textAr: e.target.value })}/></AdminField>
                <AdminField label={block.type === "heading" ? "Titre en français" : block.type === "quote" ? "Citation en français" : "Texte en français"}
                  htmlFor={"content-block-fr-" + block.id}><textarea id={"content-block-fr-" + block.id} rows={block.type === "heading" ? 2 : 4} value={block.textFr || ""} onChange={(e) => updateBlock(index, { textFr: e.target.value })}/></AdminField>
              </>}
            </div>
          </section>)}</div>}

        <div className="admin-form-section-title">تخطيط صفحة المقال</div>
        <div className="admin-form-grid">
          <AdminField label="تصميم رأس المقال" htmlFor="content-hero-layout"><AdminSelect id="content-hero-layout" value={form.heroLayout}
            onChange={(value) => change("heroLayout", value as ContentHeroLayout)} options={layoutOptions} placeholder="اختر التصميم" ariaLabel="تصميم رأس المقال"/></AdminField>
          <AdminField label="عرض منطقة القراءة" htmlFor="content-width"><AdminSelect id="content-width" value={form.contentWidth}
            onChange={(value) => change("contentWidth", value as ContentWidth)} options={widthOptions} placeholder="اختر العرض" ariaLabel="عرض المقال"/></AdminField>
          <AdminField label="اسم الكاتب بالعربية" htmlFor="content-author-ar"><input id="content-author-ar" maxLength={100} value={form.authorAr} onChange={(e) => change("authorAr", e.target.value)}/></AdminField>
          <AdminField label="Nom de l'auteur" htmlFor="content-author-fr"><input id="content-author-fr" maxLength={100} value={form.authorFr} onChange={(e) => change("authorFr", e.target.value)}/></AdminField>
        </div>
        <div className="admin-content-toggles">
          <label><input type="checkbox" checked={form.showCoverImage} onChange={(e) => change("showCoverImage", e.target.checked)}/> عرض صورة الغلاف</label>
          <label><input type="checkbox" checked={form.showPublishedDate} onChange={(e) => change("showPublishedDate", e.target.checked)}/> عرض تاريخ النشر</label>
          <label><input type="checkbox" checked={form.showAuthor} onChange={(e) => change("showAuthor", e.target.checked)}/> عرض اسم الكاتب</label>
          <label><input type="checkbox" checked={form.featured} onChange={(e) => change("featured", e.target.checked)}/> تثبيت المحتوى ضمن المميز</label>
        </div>

        <div className="admin-form-section-title">تحسين الظهور في محركات البحث</div>
        <div className="admin-form-grid">
          <AdminField label="عنوان SEO بالعربية" htmlFor="content-seo-title-ar"><input id="content-seo-title-ar" maxLength={70} value={form.seoTitleAr} onChange={(e) => change("seoTitleAr", e.target.value)}/></AdminField>
          <AdminField label="Titre SEO en français" htmlFor="content-seo-title-fr"><input id="content-seo-title-fr" maxLength={70} value={form.seoTitleFr} onChange={(e) => change("seoTitleFr", e.target.value)}/></AdminField>
          <AdminField label="وصف SEO بالعربية" htmlFor="content-seo-description-ar"><textarea id="content-seo-description-ar" rows={2} maxLength={170} value={form.seoDescriptionAr} onChange={(e) => change("seoDescriptionAr", e.target.value)}/></AdminField>
          <AdminField label="Description SEO en français" htmlFor="content-seo-description-fr"><textarea id="content-seo-description-fr" rows={2} maxLength={170} value={form.seoDescriptionFr} onChange={(e) => change("seoDescriptionFr", e.target.value)}/></AdminField>
        </div>
        {message && <AdminFeedback message={message} tone={messageTone}/>}
        <div className="admin-modal-actions"><AdminButton type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={busy || uploading}>إلغاء</AdminButton>
          <AdminButton type="submit" loading={busy} loadingText="جارٍ الحفظ..." disabled={uploading} icon="↗">حفظ المحتوى</AdminButton></div>
      </form>
    </AdminModal>}
  </div>;
}
