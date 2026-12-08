import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { Project } from "../types";

type ProjectForm = Omit<Project, "id" | "updatedAt">;
const emptyForm: ProjectForm = {
  slug: "", titleAr: "", titleFr: "", summaryAr: "", summaryFr: "",
  descriptionAr: "", descriptionFr: "", category: "cleaning", location: "",
  completedAt: "", coverImageUrl: "", status: "draft", sortOrder: 0,
};

const categoryNames: Record<string, string> = {
  cleaning: "التنظيف", construction: "البناء والتهيئة",
  maintenance: "الصيانة التقنية", "real-estate": "الخدمات العقارية",
};
const statusNames: Record<string, string> = { draft: "مسودة", published: "منشور", archived: "مؤرشف" };

export default function ProjectsPage() {
  const [items, setItems] = useState<Project[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [editing, setEditing] = useState<Project | null>(null);
  const [form, setForm] = useState<ProjectForm>(emptyForm);
  const [modalOpen, setModalOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setLoading(false); return; }
    return onSnapshot(collection(db, "projects"), (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Project).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      setLoading(false);
    }, () => { setMessage("تعذر تحميل المشاريع. تحقق من صلاحيات Firestore."); setLoading(false); });
  }, []);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((project) => {
      const statusMatch = statusFilter === "all" || project.status === statusFilter;
      const searchable = [project.titleAr, project.titleFr, project.slug, project.location, categoryNames[project.category]].filter(Boolean).join(" ").toLocaleLowerCase();
      return statusMatch && (!term || searchable.includes(term));
    });
  }, [items, search, statusFilter]);

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape" && !busy) setModalOpen(false); };
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener("keydown", onKeyDown); };
  }, [modalOpen, busy]);

  function openNew() {
    setEditing(null); setForm({ ...emptyForm }); setMessage(""); setModalOpen(true);
  }
  function openEdit(project: Project) {
    setEditing(project);
    setForm({
      slug: project.slug || "", titleAr: project.titleAr || "", titleFr: project.titleFr || "",
      summaryAr: project.summaryAr || "", summaryFr: project.summaryFr || "",
      descriptionAr: project.descriptionAr || "", descriptionFr: project.descriptionFr || "",
      category: project.category || "cleaning", location: project.location || "",
      completedAt: project.completedAt || "", coverImageUrl: project.coverImageUrl || "",
      status: project.status || "draft", sortOrder: project.sortOrder || 0,
    });
    setMessage(""); setModalOpen(true);
  }

  function change<K extends keyof ProjectForm>(key: K, value: ProjectForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function uploadCover(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setUploading(true); setMessage("");
    try {
      const image = await uploadCloudinaryImage(file, "projects");
      change("coverImageUrl", image.secureUrl);
      setMessage("تم رفع صورة الغلاف بنجاح.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة.");
    } finally { setUploading(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy || uploading) return;
    if (form.status === "published" && (!form.coverImageUrl || !form.titleAr.trim() || !form.titleFr.trim())) {
      setMessage("لنشر المشروع، أضف صورة غلاف وعنواناً باللغتين."); return;
    }
    setMessage("");
    const slug = (form.slug || form.titleFr || form.titleAr).trim().toLocaleLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
    const duplicateSlug = items.some((item) => item.slug === slug && item.id !== editing?.id);
    if (duplicateSlug) { setMessage("هذا الرابط المختصر مستخدم في مشروع آخر. اختر رابطاً مختلفاً."); return; }
    setBusy(true);
    const data = { ...form, slug, sortOrder: Number(form.sortOrder) || 0, updatedAt: serverTimestamp() };
    try {
      let id = editing?.id || "";
      if (editing) await updateDoc(doc(db, "projects", editing.id), data);
      else {
        const created = await addDoc(collection(db, "projects"), { ...data, createdAt: serverTimestamp() });
        id = created.id;
      }
      await logAdminActivity(editing ? "project_updated" : "project_created", "project", id, (editing ? "تحديث مشروع: " : "إضافة مشروع: ") + (form.titleAr || form.titleFr));
      setModalOpen(false);
    } catch { setMessage("تعذر حفظ المشروع. تحقق من الصلاحيات وحاول مجدداً."); }
    finally { setBusy(false); }
  }

  async function archive(project: Project) {
    if (!db || !window.confirm("أرشفة هذا المشروع؟ سيختفي من الموقع العام.")) return;
    try {
      await updateDoc(doc(db, "projects", project.id), { status: "archived", updatedAt: serverTimestamp() });
      await logAdminActivity("project_archived", "project", project.id, "أرشفة مشروع: " + project.titleAr);
      setMessage("تمت أرشفة المشروع.");
    } catch { setMessage("تعذرت أرشفة المشروع."); }
  }

  return <div className="admin-page">
    <div className="admin-page-heading">
      <div><h1>إدارة المشاريع</h1><p>جهّز المشاريع باللغتين، ثم انشرها على الموقع بعد مراجعتها.</p></div>
      <button className="admin-primary-button" onClick={openNew}>إضافة مشروع جديد <span>＋</span></button>
    </div>
    {message && !modalOpen && <div className="admin-inline-alert" role="status" aria-live="polite">{message}</div>}
    <div className="admin-toolbar admin-project-toolbar">
      <label className="admin-search"><span aria-hidden="true">⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث باسم المشروع أو الموقع..." aria-label="بحث في المشاريع"/>{search && <button type="button" className="admin-search-clear" onClick={() => setSearch("")} aria-label="مسح البحث">×</button>}</label>
      <select className="admin-filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="تصفية المشاريع حسب الحالة"><option value="all">كل الحالات</option><option value="published">منشورة</option><option value="draft">مسودات</option><option value="archived">مؤرشفة</option></select>
      <span className="admin-result-count">{visibleItems.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} مشروع</span>
    </div>
    {loading ? <div className="admin-loading-block"><span className="admin-loader"/>جارٍ تحميل المشاريع...</div> :
      items.length === 0 ? <div className="admin-panel admin-empty-state"><span className="admin-empty-mark">01</span><h2>ابدأ بإضافة أول مشروع</h2><p>أضف عنوان المشروع ووصفه وصورة الغلاف. المشاريع المنشورة فقط ستظهر في الموقع.</p><button className="admin-primary-button" onClick={openNew}>إنشاء مشروع <span>＋</span></button></div> :
      visibleItems.length === 0 ? <div className="admin-panel admin-empty-state"><span className="admin-empty-mark">02</span><h2>لا توجد مشاريع مطابقة</h2><p>غيّر عبارة البحث أو حالة النشر لعرض المشاريع.</p><button type="button" className="admin-outline-button" onClick={() => { setSearch(""); setStatusFilter("all"); }}>مسح التصفية</button></div> :
      <div className="admin-project-grid">{visibleItems.map((project) => <article className="admin-project-card" key={project.id}>
        <div className="admin-project-image">{project.coverImageUrl ? <img src={project.coverImageUrl} alt={project.titleAr || project.titleFr} loading="lazy" decoding="async"/> : <span>لا توجد صورة غلاف</span>}<span className={"admin-status-pill admin-status-pill--" + project.status}>{statusNames[project.status] || project.status}</span></div>
        <div className="admin-project-card-body"><div className="admin-project-meta"><span>{categoryNames[project.category] || project.category}</span><time>{project.completedAt || "—"}</time></div>
          <h2>{project.titleAr || "مشروع بدون عنوان"}</h2><p>{project.titleFr || "لا يوجد عنوان بالفرنسية"}</p>
          <div className="admin-project-card-footer"><small>آخر تعديل: {formatAdminDate(project.updatedAt)}</small><div><button onClick={() => openEdit(project)}>تعديل</button>{project.status !== "archived" && <button onClick={() => archive(project)}>أرشفة</button>}</div></div>
        </div>
      </article>)}</div>}
    {modalOpen && <div className="admin-modal-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setModalOpen(false); }}>
      <section className="admin-editor-modal" role="dialog" aria-modal="true" aria-labelledby="project-editor-title" aria-describedby="project-editor-help">
        <div className="admin-modal-heading"><div><h2 id="project-editor-title">{editing ? "تعديل المشروع" : "مشروع جديد"}</h2><p id="project-editor-help">أكمل المعلومات المطلوبة ثم احفظ التغييرات.</p></div><button className="admin-close-button" type="button" onClick={() => setModalOpen(false)} disabled={busy} aria-label="إغلاق">×</button></div>
        <form className="admin-editor-form" onSubmit={save}>
          <div className="admin-form-section-title">المعلومات الأساسية</div>
          <div className="admin-form-grid">
            <label>العنوان بالعربية<input required maxLength={120} value={form.titleAr} onChange={(e) => change("titleAr", e.target.value)}/></label>
            <label>العنوان بالفرنسية<input required maxLength={120} value={form.titleFr} onChange={(e) => change("titleFr", e.target.value)}/></label>
            <label>تصنيف المشروع<select value={form.category} onChange={(e) => change("category", e.target.value)}>{Object.entries(categoryNames).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>الموقع<input maxLength={140} value={form.location} onChange={(e) => change("location", e.target.value)} placeholder="المدينة أو الولاية"/></label>
            <label>تاريخ الإنجاز<input type="date" value={form.completedAt} onChange={(e) => change("completedAt", e.target.value)}/></label>
            <label>ترتيب العرض<input type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => change("sortOrder", Number(e.target.value))}/></label>
          </div>
          <div className="admin-form-section-title">الملخص والوصف · العربية والفرنسية</div>
          <div className="admin-form-grid">
            <label>الملخص بالعربية<textarea rows={2} maxLength={260} value={form.summaryAr} onChange={(e) => change("summaryAr", e.target.value)}/></label>
            <label>Résumé en français<textarea rows={2} maxLength={260} value={form.summaryFr} onChange={(e) => change("summaryFr", e.target.value)}/></label>
            <label>الوصف بالعربية<textarea rows={4} maxLength={2500} value={form.descriptionAr} onChange={(e) => change("descriptionAr", e.target.value)}/></label>
            <label>Description en français<textarea rows={4} maxLength={2500} value={form.descriptionFr} onChange={(e) => change("descriptionFr", e.target.value)}/></label>
          </div>
          <div className="admin-form-section-title">صورة الغلاف</div>
          <div className="admin-cover-upload">
            {form.coverImageUrl && <img src={form.coverImageUrl} alt="معاينة صورة الغلاف"/>}
            <div><label className="admin-upload-button">{uploading ? "جارٍ الرفع..." : form.coverImageUrl ? "استبدال صورة الغلاف" : "رفع صورة الغلاف"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadCover}/></label>
              <small>{isCloudinaryConfigured ? "JPG / PNG / WebP / AVIF · 8 ميغابايت كحد أقصى" : "أضف إعدادات رفع الصور لتمكين هذه الخاصية."}</small></div>
          </div>
          <div className="admin-form-grid admin-form-grid--bottom">
            <label>حالة النشر<select value={form.status} onChange={(e) => change("status", e.target.value as ProjectForm["status"])}><option value="draft">مسودة</option><option value="published">منشور</option><option value="archived">مؤرشف</option></select></label>
            <label>الرابط المختصر للمشروع<input maxLength={100} value={form.slug} onChange={(e) => change("slug", e.target.value)} placeholder="nom-du-projet"/></label>
          </div>
          {message && <p className="admin-form-feedback" role="status">{message}</p>}
          <div className="admin-modal-actions"><button type="button" className="admin-outline-button" onClick={() => setModalOpen(false)} disabled={busy}>إلغاء</button><button type="submit" className="admin-primary-button" disabled={busy || uploading}>{busy ? "جارٍ الحفظ..." : "حفظ المشروع"} <span>↗</span></button></div>
        </form>
      </section>
    </div>}
  </div>;
}
