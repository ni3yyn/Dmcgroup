import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, MAX_MEDIA_FILE_SIZE, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { MediaItem } from "../types";
import { AdminButton, AdminEmptyState, AdminFeedback, AdminField, AdminLoadingState, AdminModal, AdminPageHeading, AdminSearchInput, AdminSelect, AdminStatusPill } from "../components";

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
  const [messageTone, setMessageTone] = useState<"error" | "success" | "notice">("error");

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    return onSnapshot(collection(db, "media"), (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as MediaItem).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      setLoading(false);
    }, () => { setMessage("تعذر تحميل مكتبة الصور. تحقق من صلاحيات Firestore."); setMessageTone("error"); setLoading(false); });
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
    if (unsupported) { setMessage("نوع الملف غير مدعوم: " + unsupported.name); setMessageTone("error"); return; }
    const tooLarge = files.find((file) => file.size > MAX_MEDIA_FILE_SIZE);
    if (tooLarge) { setMessage("الصورة " + tooLarge.name + " تتجاوز الحد الأقصى 8MB."); setMessageTone("error"); return; }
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
      setMessageTone("success");
    } catch (error) {
      setMessage(completed
        ? "تم رفع " + completed + " صورة، ثم حدث خطأ: " + (error instanceof Error ? error.message : "تعذر الرفع")
        : (error instanceof Error ? error.message : "تعذر رفع الصور."));
      setMessageTone("error");
    } finally {
      setUploading(false);
      window.setTimeout(() => setUploadProgress({ completed: 0, total: 0 }), 2500);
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
      setMessage("أضف وصفاً بديلاً للصورة باللغتين قبل النشر.");
      setMessageTone("notice");
      return;
    }
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(db, "media", editing.id), { ...form, sortOrder: Number(form.sortOrder) || 0, updatedAt: serverTimestamp() });
      await logAdminActivity("media_updated", "media", editing.id, "تحديث صورة: " + (form.captionAr || editing.fileName));
      setEditing(null);
      setMessage("تم حفظ بيانات الصورة.");
      setMessageTone("success");
    } catch { setMessage("تعذر حفظ بيانات الصورة."); setMessageTone("error"); }
    finally { setBusy(false); }
  }

  async function archive(item: MediaItem) {
    if (!db || !window.confirm("أرشفة الصورة؟ ستختفي من الموقع لكنها ستبقى في حساب Cloudinary.")) return;
    try {
      await updateDoc(doc(db, "media", item.id), { status: "archived", updatedAt: serverTimestamp() });
      await logAdminActivity("media_archived", "media", item.id, "أرشفة صورة: " + item.fileName);
    } catch { setMessage("تعذرت أرشفة الصورة."); setMessageTone("error"); }
  }

  return <div className="admin-page">
    <AdminPageHeading title="مكتبة الوسائط" description="ارفع صور الموقع، ونظّم أوصافها وترتيبها وحالة ظهورها.">
      <label className={"admin-primary-button admin-file-trigger" + (uploading || !isCloudinaryConfigured ? " is-disabled" : "")}>
        {uploading ? "جارٍ رفع الصور..." : "رفع صور جديدة"} <span>＋</span>
        <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadFiles}/>
      </label>
    </AdminPageHeading>
    {!isCloudinaryConfigured && <AdminFeedback message="أكمل إعدادات خدمة الصور في إعدادات النشر لتمكين رفع الصور." tone="notice"/>}
    {message && <AdminFeedback message={message} tone={messageTone}/>}
    <div className="admin-toolbar">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="ابحث باسم الملف أو الوصف..." label="بحث في الوسائط"/>
      <AdminSelect className="admin-filter-select" value={filter} onChange={setFilter} ariaLabel="تصفية الوسائط حسب الحالة" placeholder="كل الصور" options={[{value:"all",label:"كل الصور"},{value:"draft",label:"مسودات"},{value:"published",label:"منشورة"},{value:"archived",label:"مؤرشفة"}]}/>
      <AdminSelect className="admin-filter-select" value={categoryFilter} onChange={setCategoryFilter} ariaLabel="تصفية الوسائط حسب التصنيف" placeholder="كل التصنيفات" options={[{value:"all",label:"كل التصنيفات"},...Object.entries(categoryNames).map(([value,label]) => ({value,label}))]}/>
      <span className="admin-result-count">{visible.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} صورة</span>
    </div>
    {uploading && <div className="admin-upload-progress" role="status" aria-live="polite"><span>تم رفع {uploadProgress.completed.toLocaleString("ar-DZ")} من {uploadProgress.total.toLocaleString("ar-DZ")}</span><div><i style={{ width: (uploadProgress.total ? uploadProgress.completed / uploadProgress.total * 100 : 0) + "%" }}/></div></div>}
    {loading ? <AdminLoadingState>جارٍ تحميل المكتبة...</AdminLoadingState> :
      visible.length === 0 ? <AdminEmptyState marker="02" title="مكتبة الصور فارغة" description="ارفع صوراً فعلية للمشاريع والخدمات. ستُحفظ الملفات في Cloudinary وتبقى بيانات العرض داخل لوحة DMC."/> :
      <div className="admin-media-grid">{visible.map((item) => <article className="admin-media-card" key={item.id}>
        <div className="admin-media-image"><img src={item.downloadURL} alt={item.altAr || item.fileName} loading="lazy" decoding="async"/><AdminStatusPill status={item.status} label={statusNames[item.status] || item.status}/></div>
        <div className="admin-media-card-body"><div className="admin-media-card-top"><span>{categoryNames[item.category] || item.category}</span><small>{formatBytes(item.size)}</small></div>
          <strong>{item.captionAr || item.fileName}</strong><small>{item.altAr || "لم يُضف وصف بديل بعد"}</small>
          <div className="admin-media-card-footer"><time>{formatAdminDate(item.updatedAt)}</time><div><button type="button" onClick={() => copyImageUrl(item)}>نسخ الرابط</button><button type="button" onClick={() => openEdit(item)}>تعديل</button>{item.status !== "archived" && <button type="button" onClick={() => archive(item)}>أرشفة</button>}</div></div>
        </div>
      </article>)}</div>}
    <p className="admin-media-footnote">الأرشفة تخفي الصورة من الموقع مع الاحتفاظ بالملف في مكتبة الصور. الحذف النهائي يتم من حساب خدمة الصور.</p>
    {editing && <AdminModal title="تعديل بيانات الصورة" description="حسّن الوصف البديل والتسمية قبل نشر الصورة." className="admin-media-editor" onClose={() => setEditing(null)} preventClose={busy}>
        <img className="admin-media-editor-preview" src={editing.downloadURL} alt={editing.altAr || editing.fileName} decoding="async"/>
        <form className="admin-editor-form" onSubmit={save}>
          <div className="admin-form-grid">
            <AdminField label="الوصف البديل بالعربية" htmlFor="media-alt-ar" required><input id="media-alt-ar" required maxLength={180} value={form.altAr} onChange={(e) => setForm((v) => ({...v, altAr:e.target.value}))}/></AdminField>
            <AdminField label="Texte alternatif en français" htmlFor="media-alt-fr" required><input id="media-alt-fr" required maxLength={180} value={form.altFr} onChange={(e) => setForm((v) => ({...v, altFr:e.target.value}))}/></AdminField>
            <AdminField label="التسمية بالعربية" htmlFor="media-caption-ar"><input id="media-caption-ar" maxLength={180} value={form.captionAr} onChange={(e) => setForm((v) => ({...v, captionAr:e.target.value}))}/></AdminField>
            <AdminField label="Légende en français" htmlFor="media-caption-fr"><input id="media-caption-fr" maxLength={180} value={form.captionFr} onChange={(e) => setForm((v) => ({...v, captionFr:e.target.value}))}/></AdminField>
            <AdminField label="التصنيف" htmlFor="media-category"><AdminSelect id="media-category" value={form.category} onChange={(value) => setForm((v) => ({...v, category:value}))} options={Object.entries(categoryNames).map(([value,label]) => ({value,label}))} placeholder="اختر التصنيف" ariaLabel="تصنيف الصورة"/></AdminField>
            <AdminField label="ترتيب الظهور" htmlFor="media-sort-order"><input id="media-sort-order" type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => setForm((v) => ({...v, sortOrder:Number(e.target.value)}))}/></AdminField>
            <AdminField label="حالة النشر" htmlFor="media-publish-status"><AdminSelect id="media-publish-status" value={form.status} onChange={(value) => setForm((v) => ({...v, status:value as MediaForm["status"]}))} options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]} placeholder="اختر الحالة" ariaLabel="حالة نشر الصورة"/></AdminField>
          </div>
          {message && <AdminFeedback message={message} tone={messageTone}/>}
          <div className="admin-modal-actions"><AdminButton type="button" variant="outline" onClick={() => setEditing(null)} disabled={busy}>إلغاء</AdminButton><AdminButton type="submit" loading={busy} loadingText="جارٍ الحفظ..." icon="↗">حفظ التعديلات</AdminButton></div>
        </form>
    </AdminModal>}
  </div>;
}

function formatBytes(bytes: number) {
  if (!bytes) return "—";
  return bytes > 1024 * 1024 ? (bytes / (1024 * 1024)).toFixed(1) + " MB" : Math.ceil(bytes / 1024) + " KB";
}
