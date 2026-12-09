import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent, type KeyboardEvent } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, MAX_MEDIA_FILE_SIZE, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { MediaItem } from "../types";
import { AdminButton, AdminEmptyState, AdminFeedback, AdminField, AdminModal, AdminPageHeading, AdminSearchInput, AdminSelect, AdminStatusPill } from "../components";
import { AdminMediaGridSkeleton, AdminSkeleton } from "../components/AdminSkeletons";
import "../content-editor.css";

type MediaForm = Pick<MediaItem, "altAr" | "altFr" | "captionAr" | "captionFr" | "category" | "status" | "sortOrder">;
type MediaValidationField = "altAr" | "altFr";
const emptyForm: MediaForm = { altAr: "", altFr: "", captionAr: "", captionFr: "", category: "cleaning", status: "draft", sortOrder: 0 };
const categoryNames: Record<string, string> = {
  cleaning: "التنظيف", construction: "البناء والتهيئة",
  maintenance: "الصيانة التقنية", "real-estate": "الخدمات العقارية", general: "عام",
};
const statusNames: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };
const mediaTypes = ["image/jpeg", "image/png", "image/webp", "image/avif"];

function MediaCharacterCount({ value, max }: { value: string; max: number }) {
  const count = value.length;
  return <span className={"admin-content-character-count" + (count > max * 0.9 ? " is-near-limit" : "")}>{count.toLocaleString("ar-DZ")} / {max.toLocaleString("ar-DZ")}</span>;
}

function MediaImagePreview({ item, form }: { item: MediaItem; form: MediaForm }) {
  return <figure className="admin-media-editor-figure">
    <div className="admin-media-editor-stage">
      <img src={item.downloadURL} alt={form.altAr || item.fileName} decoding="async"
        onError={(event) => { event.currentTarget.dataset.imageError = "true"; }}/>
    </div>
    <figcaption>
      <strong>{form.captionAr || item.fileName}</strong>
      <span>{form.altAr || "سيظهر الوصف البديل هنا بعد إضافته."}</span>
    </figcaption>
  </figure>;
}

export default function MediaPage() {
  const [items, setItems] = useState<MediaItem[]>([]);
  const [editing, setEditing] = useState<MediaItem | null>(null);
  const [form, setForm] = useState<MediaForm>(emptyForm);
  const [filter, setFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [uploadProgress, setUploadProgress] = useState({ completed: 0, total: 0 });
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success" | "notice">("error");
  const [advancedMode, setAdvancedMode] = useState(false);
  const [formDirty, setFormDirty] = useState(false);
  const [modalClosing, setModalClosing] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<MediaValidationField, boolean>>({ altAr: false, altFr: false });
  const [frenchOpen, setFrenchOpen] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const progressTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    return onSnapshot(collection(db, "media"), (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as MediaItem).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      setLoading(false);
    }, () => { setMessage("تعذر تحميل مكتبة الصور. تحقق من صلاحيات Firestore."); setMessageTone("error"); setLoading(false); });
  }, []);

  useEffect(() => () => {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    if (progressTimerRef.current !== null) window.clearTimeout(progressTimerRef.current);
  }, []);

  const visible = useMemo(() => items.filter((item) => {
    const statusMatch = filter === "all" || item.status === filter;
    const categoryMatch = categoryFilter === "all" || item.category === categoryFilter;
    const term = search.trim().toLocaleLowerCase();
    const text = [item.fileName, item.captionAr, item.captionFr, item.altAr, item.altFr, categoryNames[item.category]]
      .filter(Boolean).join(" ").toLocaleLowerCase();
    return statusMatch && categoryMatch && (!term || text.includes(term));
  }), [items, filter, categoryFilter, search]);

  function changeForm<K extends keyof MediaForm>(key: K, value: MediaForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFormDirty(true);
    if (key === "altAr" || key === "altFr") {
      const field = key as MediaValidationField;
      if (validationErrors[field]) {
        setValidationErrors((current) => ({ ...current, [field]: false }));
        setMessage("");
      }
      if (key === "altFr") setFrenchOpen(true);
    }
    if (key === "captionFr") setFrenchOpen(true);
    if (key === "status" && value !== "published") {
      setValidationErrors({ altAr: false, altFr: false });
      setMessage("");
    }
  }

  function openEdit(item: MediaItem) {
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setModalClosing(false);
    setEditing(item);
    setForm({
      altAr: item.altAr || "", altFr: item.altFr || "",
      captionAr: item.captionAr || "", captionFr: item.captionFr || "",
      category: item.category || "general", status: item.status || "draft",
      sortOrder: item.sortOrder || 0,
    });
    setAdvancedMode(false);
    setFrenchOpen(Boolean(item.altFr || item.captionFr));
    setValidationErrors({ altAr: false, altFr: false });
    setFormDirty(false);
    setMessage("");
  }

  function closeEditor(skipConfirmation = false, allowBusy = false) {
    if ((busy && !allowBusy) || modalClosing) return;
    if (!skipConfirmation && formDirty && !window.confirm("لديك تعديلات غير محفوظة. هل تريد إغلاق المحرر وفقدانها؟")) return;
    if (closeTimerRef.current !== null) window.clearTimeout(closeTimerRef.current);
    setModalClosing(true);
    setFormDirty(false);
    closeTimerRef.current = window.setTimeout(() => {
      setEditing(null);
      setModalClosing(false);
      setAdvancedMode(false);
      setValidationErrors({ altAr: false, altFr: false });
      closeTimerRef.current = null;
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 1 : 240);
  }

  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || !db) return;
    const unsupported = files.find((file) => !mediaTypes.includes(file.type));
    if (unsupported) { setMessage("نوع الملف غير مدعوم: " + unsupported.name); setMessageTone("error"); return; }
    const tooLarge = files.find((file) => file.size > MAX_MEDIA_FILE_SIZE);
    if (tooLarge) { setMessage("الصورة " + tooLarge.name + " تتجاوز الحد الأقصى 8MB."); setMessageTone("error"); return; }
    setUploading(true); setMessage("");
    let completed = 0;
    setUploadProgress({ completed, total: files.length });
    try {
      for (const file of files) {
        const uploaded = await uploadCloudinaryImage(file, "gallery");
        const sortOrder = items.length + completed;
        const mediaRef = await addDoc(collection(db, "media"), {
          publicId: uploaded.publicId,
          downloadURL: uploaded.secureUrl,
          fileName: file.name,
          contentType: file.type,
          size: uploaded.bytes,
          width: uploaded.width,
          height: uploaded.height,
          format: uploaded.format,
          altAr: "", altFr: "", captionAr: "", captionFr: "",
          category: "general", status: "draft",
          sortOrder,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        completed += 1;
        setUploadProgress({ completed, total: files.length });

        // A single upload moves straight into its metadata editor. Batch uploads
        // remain a queue of drafts so one large selection does not open dialogs.
        if (files.length === 1) {
          openEdit({
            id: mediaRef.id,
            publicId: uploaded.publicId,
            downloadURL: uploaded.secureUrl,
            fileName: file.name,
            contentType: file.type,
            size: uploaded.bytes,
            altAr: "", altFr: "", captionAr: "", captionFr: "",
            category: "general", status: "draft", sortOrder,
            createdAt: new Date(), updatedAt: new Date(),
          });
          setMessage("تم رفع الصورة. أضف عنوانها ووصفها، ثم احفظها أو انشرها.");
          setMessageTone("notice");
        }
      }
      if (files.length > 1) {
        setMessage("تم رفع " + completed + " صور وإضافتها كمسودات. يمكنك تحرير كل صورة على حدة.");
        setMessageTone("success");
      }
    } catch (error) {
      setMessage(completed
        ? "تم رفع " + completed + " صورة، ثم حدث خطأ: " + (error instanceof Error ? error.message : "تعذر الرفع")
        : (error instanceof Error ? error.message : "تعذر رفع الصور."));
      setMessageTone("error");
    } finally {
      setUploading(false);
      if (progressTimerRef.current !== null) window.clearTimeout(progressTimerRef.current);
      progressTimerRef.current = window.setTimeout(() => {
        setUploadProgress({ completed: 0, total: 0 });
        progressTimerRef.current = null;
      }, 2500);
    }
  }

  async function copyImageUrl(item: MediaItem) {
    try {
      await navigator.clipboard.writeText(item.downloadURL);
      setMessage("تم نسخ رابط الصورة.");
      setMessageTone("success");
    } catch {
      setMessage("تعذر نسخ الرابط من هذا المتصفح.");
      setMessageTone("error");
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !editing || busy || modalClosing) return;
    if (form.status === "published") {
      const errors = { altAr: !form.altAr.trim(), altFr: !form.altFr.trim() };
      if (errors.altAr || errors.altFr) {
        setValidationErrors(errors);
        setMessage("أضف الوصف البديل للصورة باللغتين قبل نشرها.");
        setMessageTone("error");
        if (errors.altFr) {
          setAdvancedMode(true);
          setFrenchOpen(true);
        }
        window.requestAnimationFrame(() => {
          document.getElementById(errors.altAr ? "media-alt-ar" : "media-alt-fr")?.focus();
        });
        return;
      }
    }
    setValidationErrors({ altAr: false, altFr: false });
    setBusy(true);
    setMessage("");
    try {
      await updateDoc(doc(db, "media", editing.id), {
        ...form,
        sortOrder: Number(form.sortOrder) || 0,
        updatedAt: serverTimestamp(),
      });
      try {
        await logAdminActivity("media_updated", "media", editing.id, "تحديث صورة: " + (form.captionAr || editing.fileName));
      } catch { /* Saving media must not fail when the activity log is unavailable. */ }
      setFormDirty(false);
      setMessage("تم حفظ بيانات الصورة.");
      setMessageTone("success");
      closeEditor(true, true);
    } catch {
      setMessage("تعذر حفظ بيانات الصورة. تحقق من الاتصال وصلاحيات Firestore.");
      setMessageTone("error");
    } finally {
      setBusy(false);
    }
  }

  async function archive(item: MediaItem) {
    if (!db || !window.confirm("أرشفة الصورة؟ ستختفي من الموقع لكنها ستبقى في حساب Cloudinary.")) return;
    try {
      await updateDoc(doc(db, "media", item.id), { status: "archived", updatedAt: serverTimestamp() });
      try { await logAdminActivity("media_archived", "media", item.id, "أرشفة صورة: " + item.fileName); } catch { /* no-op */ }
    } catch { setMessage("تعذرت أرشفة الصورة."); setMessageTone("error"); }
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
      event.preventDefault();
      event.currentTarget.requestSubmit();
    }
  }

  return <div className="admin-page">
    <AdminPageHeading title="مكتبة الوسائط" description="ارفع صور الموقع، ونظّم أوصافها وترتيبها وحالة ظهورها.">
      <label className={"admin-primary-button admin-file-trigger" + (uploading || !isCloudinaryConfigured ? " is-disabled" : "")}>
        {uploading ? "جارٍ رفع الصور..." : "رفع صور جديدة"} <span>＋</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadFiles}/>
      </label>
    </AdminPageHeading>
    {!isCloudinaryConfigured && <AdminFeedback message="أكمل إعدادات خدمة الصور في إعدادات النشر لتمكين رفع الصور." tone="notice"/>}
    {message && !editing && <AdminFeedback message={message} tone={messageTone}/>}
    <div className="admin-toolbar">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="ابحث باسم الملف أو الوصف..." label="بحث في الوسائط"/>
      <AdminSelect className="admin-filter-select" value={filter} onChange={setFilter} ariaLabel="تصفية الوسائط حسب الحالة" placeholder="كل الصور" options={[{value:"all",label:"كل الصور"},{value:"draft",label:"مسودات"},{value:"published",label:"منشورة"},{value:"archived",label:"مؤرشفة"}]}/>
      <AdminSelect className="admin-filter-select" value={categoryFilter} onChange={setCategoryFilter} ariaLabel="تصفية الوسائط حسب التصنيف" placeholder="كل التصنيفات" options={[{value:"all",label:"كل التصنيفات"},...Object.entries(categoryNames).map(([value,label]) => ({value,label}))]}/>
      <span className="admin-result-count">{loading ? <AdminSkeleton className="admin-skeleton--line admin-skeleton--count"/> : `${visible.length.toLocaleString("ar-DZ")} من ${items.length.toLocaleString("ar-DZ")} صورة`}</span>
    </div>
    {uploading && <div className="admin-upload-progress" role="status" aria-live="polite"><span>تم رفع {uploadProgress.completed.toLocaleString("ar-DZ")} من {uploadProgress.total.toLocaleString("ar-DZ")}</span><div><i style={{ width: (uploadProgress.total ? uploadProgress.completed / uploadProgress.total * 100 : 0) + "%" }}/></div></div>}
    {loading ? <AdminMediaGridSkeleton/> :
      visible.length === 0 ? <AdminEmptyState marker="02" title="مكتبة الصور فارغة" description="ارفع صوراً فعلية للمشاريع والخدمات. ستُحفظ الملفات في Cloudinary وتبقى بيانات العرض داخل لوحة DMC."/> :
      <div className="admin-media-grid">{visible.map((item) => <article className="admin-media-card" key={item.id}>
        <div className="admin-media-image"><img src={item.downloadURL} alt={item.altAr || item.fileName} loading="lazy" decoding="async"/><AdminStatusPill status={item.status} label={statusNames[item.status] || item.status}/></div>
        <div className="admin-media-card-body">
          <div className="admin-media-card-top">
            <span>{categoryNames[item.category] || item.category}</span>
            <time aria-label="تاريخ إضافة الصورة">{formatAdminDate(item.createdAt || item.updatedAt)}</time>
          </div>
          <strong>{item.captionAr || item.fileName}</strong>
          <small>{item.altAr || "لم يُضف وصف بديل بعد"}</small>
          <div className={"admin-media-card-actions" + (item.status === "archived" ? " is-archived" : "")}>
            <button type="button" className="is-edit" onClick={() => openEdit(item)}>تعديل البيانات</button>
            <button type="button" className="is-copy" onClick={() => copyImageUrl(item)}>نسخ الرابط</button>
            {item.status !== "archived" && <button type="button" className="is-archive" onClick={() => archive(item)}>أرشفة</button>}
          </div>
        </div>
      </article>)}</div>}
    <p className="admin-media-footnote">الأرشفة تخفي الصورة من الموقع مع الاحتفاظ بالملف في مكتبة الصور. الحذف النهائي يتم من حساب خدمة الصور.</p>
    {editing && <AdminModal className="admin-content-editor-modal" title="تعديل بيانات الصورة"
      description="حرّر وصف الصورة وتسمية العرض وحالة نشرها من مساحة موحّدة."
      headerAccessory={
        <div className="admin-content-header-tools">
          <span className="admin-content-mode-label">{advancedMode ? "الحقول المتقدمة" : "التحرير السريع"}</span>
          <button type="button" className="admin-content-mode-switch" onClick={() => setAdvancedMode((current) => !current)}
            aria-pressed={advancedMode} aria-label={advancedMode ? "العودة إلى التحرير السريع" : "فتح الحقول المتقدمة"}>
            {advancedMode ? "سريع" : "متقدم"}
          </button>
        </div>
      }
      onClose={closeEditor} closing={modalClosing} preventClose={busy || modalClosing}>
      <form className="admin-editor-form admin-content-editor-form" noValidate onSubmit={save} onKeyDown={handleEditorKeyDown}>
        <div className="admin-content-editor-scroll">
          {!advancedMode ? <div className="admin-content-quick-editor">
            <div className="admin-content-editor-welcome">
              <div>
                <span className="admin-content-editor-kicker">مكتبة الوسائط</span>
                <h3>{form.captionAr || editing.fileName}</h3>
                <p>{editing.fileName} · {formatBytes(editing.size)} · {editing.contentType || "صورة"}</p>
              </div>
              <div className="admin-content-editor-summary">
                <span className={"admin-content-editor-status-dot is-" + form.status}/>
                <strong>{statusNames[form.status]}</strong>
                <small>{formDirty ? "توجد تعديلات غير محفوظة" : "بيانات الصورة"}</small>
              </div>
            </div>
            <section className="admin-content-quick-cover">
              <div className="admin-content-quick-section-heading">
                <strong>معاينة الصورة</strong>
                <span>تتحدّث المعاينة مباشرة مع تغييرات النصوص.</span>
              </div>
              <div className="admin-content-quick-cover-row admin-media-editor-quick-row">
                <MediaImagePreview item={editing} form={form}/>
                <div className="admin-content-quick-cover-fields">
                  <AdminField label="الوصف البديل بالعربية" htmlFor="media-alt-ar" required hint="وصف موجز لما يظهر فعلياً في الصورة. مطلوب قبل النشر.">
                    <input id="media-alt-ar" className={validationErrors.altAr ? "is-invalid" : ""} aria-invalid={validationErrors.altAr || undefined}
                      maxLength={180} value={form.altAr} onChange={(event) => changeForm("altAr", event.target.value)} placeholder="مثال: مدخل مبنى حديث"/>
                    <MediaCharacterCount value={form.altAr} max={180}/>
                  </AdminField>
                  <AdminField label="التسمية بالعربية" htmlFor="media-caption-ar" hint="تظهر أسفل الصورة في معرض الموقع.">
                    <input id="media-caption-ar" maxLength={180} value={form.captionAr}
                      onChange={(event) => changeForm("captionAr", event.target.value)} placeholder="اكتب تسمية الصورة..."/>
                    <MediaCharacterCount value={form.captionAr} max={180}/>
                  </AdminField>
                  <AdminField label="حالة النشر" htmlFor="media-quick-status" hint="عند اختيار النشر، سيطلب المحرر الوصف الفرنسي إن كان ناقصاً.">
                    <AdminSelect id="media-quick-status" value={form.status}
                      onChange={(value) => changeForm("status", value as MediaForm["status"])}
                      options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]}
                      placeholder="اختر حالة النشر" ariaLabel="حالة نشر الصورة"/>
                  </AdminField>
                </div>
              </div>
            </section>
          </div> : <>
            <div className="admin-content-editor-welcome">
              <div>
                <span className="admin-content-editor-kicker">مساحة تحرير الوسائط</span>
                <h3>راجع تفاصيل الصورة وإعدادات نشرها</h3>
                <p>الملف الأصلي محفوظ في Cloudinary. هذه الحقول تتحكم في طريقة وصفه وتصنيفه وعرضه داخل الموقع.</p>
              </div>
              <div className="admin-content-editor-summary">
                <span className={"admin-content-editor-status-dot is-" + form.status}/>
                <strong>{statusNames[form.status]}</strong>
                <small>{editing.fileName}</small>
              </div>
            </div>

            <section className="admin-content-editor-section">
              <div className="admin-content-section-heading">
                <span>01</span><div><h3>الصورة والنصوص البديلة</h3><p>تحقق من الصورة ثم أضف أوصافها بالعربية والفرنسية.</p></div>
              </div>
              <div className="admin-media-editor-advanced-preview">
                <MediaImagePreview item={editing} form={form}/>
                <div className="admin-media-editor-file-details">
                  <strong>معلومات الملف</strong>
                  <span>{editing.fileName}</span>
                  <span>{formatBytes(editing.size)}</span>
                  <span>{editing.contentType || "نوع غير محدد"}</span>
                </div>
              </div>
              <div className="admin-form-grid admin-content-form-grid">
                <AdminField label="الوصف البديل بالعربية" htmlFor="media-alt-ar" required hint="يصف ما يظهر في الصورة لقارئات الشاشة ومحركات البحث.">
                  <input id="media-alt-ar" className={validationErrors.altAr ? "is-invalid" : ""} aria-invalid={validationErrors.altAr || undefined}
                    maxLength={180} value={form.altAr} onChange={(event) => changeForm("altAr", event.target.value)} placeholder="وصف دقيق ومختصر للصورة"/>
                  <MediaCharacterCount value={form.altAr} max={180}/>
                </AdminField>
                <AdminField label="التسمية بالعربية" htmlFor="media-caption-ar" hint="تظهر للزائر أسفل الصورة في المعرض.">
                  <input id="media-caption-ar" maxLength={180} value={form.captionAr}
                    onChange={(event) => changeForm("captionAr", event.target.value)} placeholder="تسمية الصورة"/>
                  <MediaCharacterCount value={form.captionAr} max={180}/>
                </AdminField>
              </div>
              <details className="admin-content-optional-translation" open={frenchOpen}
                onToggle={(event) => setFrenchOpen(event.currentTarget.open)}>
                <summary><span><strong>بيانات الصورة بالفرنسية</strong><small>الوصف البديل مطلوب عند نشر الصورة على النسخة الفرنسية.</small></span><em>إظهار / إخفاء</em></summary>
                <div className="admin-content-translation-grid">
                  <AdminField label="Texte alternatif en français" htmlFor="media-alt-fr" required>
                    <input id="media-alt-fr" className={validationErrors.altFr ? "is-invalid" : ""} aria-invalid={validationErrors.altFr || undefined}
                      maxLength={180} value={form.altFr} onChange={(event) => changeForm("altFr", event.target.value)} placeholder="Description précise de l'image"/>
                    <MediaCharacterCount value={form.altFr} max={180}/>
                  </AdminField>
                  <AdminField label="Légende en français" htmlFor="media-caption-fr">
                    <input id="media-caption-fr" maxLength={180} value={form.captionFr}
                      onChange={(event) => changeForm("captionFr", event.target.value)} placeholder="Légende affichée sous l'image"/>
                    <MediaCharacterCount value={form.captionFr} max={180}/>
                  </AdminField>
                </div>
              </details>
            </section>

            <section className="admin-content-editor-section">
              <div className="admin-content-section-heading">
                <span>02</span><div><h3>التصنيف والنشر</h3><p>نظّم الصورة وحدد ترتيبها وحالتها في مكتبة الوسائط.</p></div>
              </div>
              <div className="admin-form-grid admin-content-form-grid">
                <AdminField label="التصنيف" htmlFor="media-category">
                  <AdminSelect id="media-category" value={form.category} onChange={(value) => changeForm("category", value)}
                    options={Object.entries(categoryNames).map(([value,label]) => ({value,label}))}
                    placeholder="اختر التصنيف" ariaLabel="تصنيف الصورة"/>
                </AdminField>
                <AdminField label="ترتيب الظهور" htmlFor="media-sort-order" hint="الأرقام الأصغر تظهر أولاً.">
                  <input id="media-sort-order" type="number" min={0} max={9999} value={form.sortOrder}
                    onChange={(event) => changeForm("sortOrder", Number(event.target.value))}/>
                </AdminField>
                <AdminField label="حالة النشر" htmlFor="media-publish-status" hint="لا تظهر المسودات أو الصور المؤرشفة في المعرض العام.">
                  <AdminSelect id="media-publish-status" value={form.status} onChange={(value) => changeForm("status", value as MediaForm["status"])}
                    options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]}
                    placeholder="اختر الحالة" ariaLabel="حالة نشر الصورة"/>
                </AdminField>
              </div>
            </section>
          </>}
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
              <AdminButton type="button" variant="outline" onClick={() => closeEditor()} disabled={busy || modalClosing}>إلغاء</AdminButton>
              <AdminButton type="submit" loading={busy} loadingText={form.status === "published" ? "جارٍ النشر..." : "جارٍ حفظ بيانات الصورة..."} disabled={modalClosing} icon="↗">{form.status === "published" ? "نشر الصورة" : "حفظ التعديلات"}</AdminButton>
            </div>
          </div>
        </footer>
      </form>
    </AdminModal>}
  </div>;
}

function formatBytes(bytes: number) {
  if (!bytes) return "—";
  return bytes > 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + " MB" : Math.ceil(bytes / 1024) + " KB";
}
