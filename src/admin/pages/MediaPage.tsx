import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, MAX_MEDIA_FILE_SIZE, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { MediaItem } from "../types";

type MediaForm = Pick<MediaItem, "altAr" | "altFr" | "captionAr" | "captionFr" | "category" | "status" | "sortOrder">;
const emptyForm: MediaForm = { altAr: "", altFr: "", captionAr: "", captionFr: "", category: "cleaning", status: "draft", sortOrder: 0 };
const categoryNames: Record<string, string> = {
  cleaning: "التنظيف", construction: "البناء والتهيئة",
  maintenance: "الصيانة التقنية", "real-estate": "الخدمات العقارية", general: "عام",
};
const statusNames: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };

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

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setLoading(false); return; }
    return onSnapshot(collection(db, "media"), (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as MediaItem).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      setLoading(false);
    }, () => { setMessage("تعذر تحميل مكتبة الصور. تحقق من صلاحيات Firestore."); setLoading(false); });
  }, []);

  const visible = useMemo(() => items.filter((item) => {
    const statusMatch = filter === "all" || item.status === filter;
    const categoryMatch = categoryFilter === "all" || item.category === categoryFilter;
    const term = search.trim().toLocaleLowerCase();
    const text = [item.fileName, item.captionAr, item.captionFr, item.altAr, item.altFr, categoryNames[item.category]]
      .filter(Boolean).join(" ").toLocaleLowerCase();
    return statusMatch && categoryMatch && (!term || text.includes(term));
  }), [items, filter, categoryFilter, search]);

  async function uploadFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length || !db) return;
    const unsupported = files.find((file) => !["image/jpeg", "image/png", "image/webp", "image/avif"].includes(file.type));
    if (unsupported) { setMessage("نوع الملف غير مدعوم: " + unsupported.name); return; }
    const tooLarge = files.find((file) => file.size > MAX_MEDIA_FILE_SIZE);
    if (tooLarge) { setMessage("الصورة " + tooLarge.name + " تتجاوز الحد الأقصى 8MB."); return; }
    setUploading(true); setMessage("");
    let completed = 0;
    setUploadProgress({ completed, total: files.length });
    try {
      for (const file of files) {
        const uploaded = await uploadCloudinaryImage(file, "gallery");
        await addDoc(collection(db, "media"), {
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
          sortOrder: items.length + completed,
          createdAt: serverTimestamp(), updatedAt: serverTimestamp(),
        });
        completed += 1;
        setUploadProgress({ completed, total: files.length });
      }
      setMessage("تم رفع " + completed + " صورة وإضافتها كمسودات. أضف النصوص البديلة قبل النشر.");
    } catch (error) {
      setMessage(completed
        ? "تم رفع " + completed + " صورة، ثم حدث خطأ: " + (error instanceof Error ? error.message : "تعذر الرفع")
        : (error instanceof Error ? error.message : "تعذر رفع الصور."));
    } finally {
      setUploading(false);
      window.setTimeout(() => setUploadProgress({ completed: 0, total: 0 }), 2500);
    }
  }

  useEffect(() => {
    if (!editing) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) setEditing(null); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [editing, busy]);

  async function copyImageUrl(item: MediaItem) {
    try { await navigator.clipboard.writeText(item.downloadURL); setMessage("تم نسخ رابط الصورة."); }
    catch { setMessage("تعذر نسخ الرابط من هذا المتصفح."); }
  }

  function openEdit(item: MediaItem) {
    setEditing(item);
    setForm({
      altAr: item.altAr || "", altFr: item.altFr || "",
      captionAr: item.captionAr || "", captionFr: item.captionFr || "",
      category: item.category || "general", status: item.status || "draft",
      sortOrder: item.sortOrder || 0,
    });
    setMessage("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !editing || busy) return;
    if (form.status === "published" && (!form.altAr.trim() || !form.altFr.trim())) {
      setMessage("أضف وصفاً بديلاً للصورة باللغتين قبل النشر."); return;
    }
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(db, "media", editing.id), { ...form, sortOrder: Number(form.sortOrder) || 0, updatedAt: serverTimestamp() });
      await logAdminActivity("media_updated", "media", editing.id, "تحديث صورة: " + (form.captionAr || editing.fileName));
      setEditing(null);
    } catch { setMessage("تعذر حفظ بيانات الصورة."); }
    finally { setBusy(false); }
  }

  async function archive(item: MediaItem) {
    if (!db || !window.confirm("أرشفة الصورة؟ ستختفي من الموقع لكنها ستبقى في حساب Cloudinary.")) return;
    try {
      await updateDoc(doc(db, "media", item.id), { status: "archived", updatedAt: serverTimestamp() });
      await logAdminActivity("media_archived", "media", item.id, "أرشفة صورة: " + item.fileName);
    } catch { setMessage("تعذرت أرشفة الصورة."); }
  }

  return <div className="admin-page">
    <div className="admin-page-heading">
      <div><h1>مكتبة الوسائط</h1><p>ارفع صور الموقع، ونظّم أوصافها وترتيبها وحالة ظهورها.</p></div>
      <label className={"admin-primary-button admin-file-trigger" + (uploading || !isCloudinaryConfigured ? " is-disabled" : "")}>
        {uploading ? "جارٍ رفع الصور..." : "رفع صور جديدة"} <span>＋</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadFiles}/>
      </label>
    </div>
    {!isCloudinaryConfigured && <div className="admin-inline-alert">أكمل إعدادات خدمة الصور في إعدادات النشر لتمكين رفع الصور.</div>}
    {message && <div className="admin-inline-alert" role="status">{message}</div>}
    <div className="admin-toolbar">
      <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث باسم الملف أو الوصف..." aria-label="بحث في الوسائط"/>{search && <button type="button" className="admin-search-clear" onClick={() => setSearch("")} aria-label="مسح البحث">×</button>}</label>
      <select className="admin-filter-select" value={filter} onChange={(event) => setFilter(event.target.value)} aria-label="تصفية الوسائط حسب الحالة"><option value="all">كل الصور</option><option value="draft">مسودات</option><option value="published">منشورة</option><option value="archived">مؤرشفة</option></select>
      <select className="admin-filter-select" value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} aria-label="تصفية الوسائط حسب التصنيف"><option value="all">كل التصنيفات</option>{Object.entries(categoryNames).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select>
      <span className="admin-result-count">{visible.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} صورة</span>
    </div>
    {uploading && <div className="admin-upload-progress" role="status" aria-live="polite"><span>تم رفع {uploadProgress.completed} من {uploadProgress.total}</span><div><i style={{ width: (uploadProgress.total ? uploadProgress.completed / uploadProgress.total * 100 : 0) + "%" }}/></div></div>}
    {loading ? <div className="admin-loading-block"><span className="admin-loader"/>جارٍ تحميل المكتبة...</div> :
      visible.length === 0 ? <div className="admin-panel admin-empty-state"><span className="admin-empty-mark">02</span><h2>مكتبة الصور فارغة</h2><p>ارفع صوراً فعلية للمشاريع والخدمات. ستُحفظ الملفات في Cloudinary وتبقى بيانات العرض داخل لوحة DMC.</p></div> :
      <div className="admin-media-grid">{visible.map((item) => <article className="admin-media-card" key={item.id}>
        <div className="admin-media-image"><img src={item.downloadURL} alt={item.altAr || item.fileName} loading="lazy" decoding="async"/><span className={"admin-status-pill admin-status-pill--" + item.status}>{statusNames[item.status] || item.status}</span></div>
        <div className="admin-media-card-body"><div className="admin-media-card-top"><span>{categoryNames[item.category] || item.category}</span><small>{formatBytes(item.size)}</small></div>
          <strong>{item.captionAr || item.fileName}</strong><small>{item.altAr || "لم يُضف وصف بديل بعد"}</small>
          <div className="admin-media-card-footer"><time>{formatAdminDate(item.updatedAt)}</time><div><button type="button" onClick={() => copyImageUrl(item)}>نسخ الرابط</button><button type="button" onClick={() => openEdit(item)}>تعديل</button>{item.status !== "archived" && <button type="button" onClick={() => archive(item)}>أرشفة</button>}</div></div>
        </div>
      </article>)}</div>}
    <p className="admin-media-footnote">الأرشفة تخفي الصورة من الموقع مع الاحتفاظ بالملف في مكتبة الصور. الحذف النهائي يتم من حساب خدمة الصور.</p>
    {editing && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setEditing(null); }}>
      <section className="admin-editor-modal admin-media-editor" role="dialog" aria-modal="true" aria-labelledby="media-editor-title" aria-describedby="media-editor-help">
        <div className="admin-modal-heading"><div><h2 id="media-editor-title">تعديل بيانات الصورة</h2><p id="media-editor-help">حسّن الوصف البديل والتسمية قبل نشر الصورة.</p></div><button className="admin-close-button" type="button" onClick={() => setEditing(null)} disabled={busy} aria-label="إغلاق">×</button></div>
        <img className="admin-media-editor-preview" src={editing.downloadURL} alt={editing.altAr || editing.fileName}/>
        <form className="admin-editor-form" onSubmit={save}>
          <div className="admin-form-grid">
            <label>الوصف البديل بالعربية<input required maxLength={180} value={form.altAr} onChange={(e) => setForm((v) => ({...v, altAr:e.target.value}))}/></label>
            <label>Texte alternatif en français<input required maxLength={180} value={form.altFr} onChange={(e) => setForm((v) => ({...v, altFr:e.target.value}))}/></label>
            <label>التسمية بالعربية<input maxLength={180} value={form.captionAr} onChange={(e) => setForm((v) => ({...v, captionAr:e.target.value}))}/></label>
            <label>Légende en français<input maxLength={180} value={form.captionFr} onChange={(e) => setForm((v) => ({...v, captionFr:e.target.value}))}/></label>
            <label>التصنيف<select value={form.category} onChange={(e) => setForm((v) => ({...v, category:e.target.value}))}>{Object.entries(categoryNames).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>ترتيب الظهور<input type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => setForm((v) => ({...v, sortOrder:Number(e.target.value)}))}/></label>
            <label>حالة النشر<select value={form.status} onChange={(e) => setForm((v) => ({...v, status:e.target.value as MediaForm["status"]}))}><option value="draft">مسودة</option><option value="published">منشور</option><option value="archived">مؤرشف</option></select></label>
          </div>
          {message && <p className="admin-form-feedback" role="status">{message}</p>}
          <div className="admin-modal-actions"><button type="button" className="admin-outline-button" onClick={() => setEditing(null)} disabled={busy}>إلغاء</button><button type="submit" className="admin-primary-button" disabled={busy}>{busy ? "جارٍ الحفظ..." : "حفظ التعديلات"} <span>↗</span></button></div>
        </form>
      </section>
    </div>}
  </div>;
}

function formatBytes(bytes: number) {
  if (!bytes) return "—";
  return bytes > 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + " MB" : Math.ceil(bytes / 1024) + " KB";
}
