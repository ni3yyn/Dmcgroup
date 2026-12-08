import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { addDoc, collection, doc, onSnapshot, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { isCloudinaryConfigured, uploadCloudinaryImage } from "../../lib/cloudinary";
import { logAdminActivity, formatAdminDate } from "../data";
import type { Project } from "../types";
import { AdminButton, AdminEmptyState, AdminFeedback, AdminField, AdminLoadingState, AdminModal, AdminPageHeading, AdminSearchInput, AdminSelect, AdminStatusPill } from "../components";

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
  const [messageTone, setMessageTone] = useState<"error" | "success" | "notice">("error");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    return onSnapshot(collection(db, "projects"), (snapshot) => {
      setItems(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Project).sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0)));
      setLoading(false);
    }, () => { setMessage("تعذر تحميل المشاريع. تحقق من صلاحيات Firestore."); setMessageTone("error"); setLoading(false); });
  }, []);

  const visibleItems = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((project) => {
      const statusMatch = statusFilter === "all" || project.status === statusFilter;
      const searchable = [project.titleAr, project.titleFr, project.slug, project.location, categoryNames[project.category]].filter(Boolean).join(" ").toLocaleLowerCase();
      return statusMatch && (!term || searchable.includes(term));
    });
  }, [items, search, statusFilter]);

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
      setMessageTone("success");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر رفع الصورة.");
      setMessageTone("error");
    } finally { setUploading(false); }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || busy || uploading) return;
    if (form.status === "published" && (!form.coverImageUrl || !form.titleAr.trim() || !form.titleFr.trim())) {
      setMessage("لنشر المشروع، أضف صورة غلاف وعنواناً باللغتين."); setMessageTone("notice"); return;
    }
    setMessage("");
    const slug = (form.slug || form.titleFr || form.titleAr).trim().toLocaleLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "project";
    const duplicateSlug = items.some((item) => item.slug === slug && item.id !== editing?.id);
    if (duplicateSlug) { setMessage("هذا الرابط المختصر مستخدم في مشروع آخر. اختر رابطاً مختلفاً."); setMessageTone("error"); return; }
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
      setMessage(editing ? "تم تحديث المشروع بنجاح." : "تمت إضافة المشروع بنجاح.");
      setMessageTone("success");
    } catch { setMessage("تعذر حفظ المشروع. تحقق من الصلاحيات وحاول مجدداً."); setMessageTone("error"); }
    finally { setBusy(false); }
  }

  async function archive(project: Project) {
    if (!db || !window.confirm("أرشفة هذا المشروع؟ سيختفي من الموقع العام.")) return;
    try {
      await updateDoc(doc(db, "projects", project.id), { status: "archived", updatedAt: serverTimestamp() });
      await logAdminActivity("project_archived", "project", project.id, "أرشفة مشروع: " + project.titleAr);
      setMessage("تمت أرشفة المشروع.");
      setMessageTone("success");
    } catch { setMessage("تعذرت أرشفة المشروع."); setMessageTone("error"); }
  }

  return <div className="admin-page">
    <AdminPageHeading title="إدارة المشاريع" description="جهّز المشاريع باللغتين، ثم انشرها على الموقع بعد مراجعتها.">
      <AdminButton onClick={openNew} icon="＋">إضافة مشروع جديد</AdminButton>
    </AdminPageHeading>
    {message && !modalOpen && <AdminFeedback message={message} tone={messageTone}/>}
    <div className="admin-toolbar admin-project-toolbar">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="ابحث باسم المشروع أو الموقع..." label="بحث في المشاريع"/>
      <AdminSelect className="admin-filter-select" value={statusFilter} onChange={setStatusFilter} ariaLabel="تصفية المشاريع حسب الحالة" placeholder="كل الحالات" options={[{value:"all",label:"كل الحالات"},{value:"published",label:"منشورة"},{value:"draft",label:"مسودات"},{value:"archived",label:"مؤرشفة"}]}/>
      <span className="admin-result-count">{visibleItems.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} مشروع</span>
    </div>
    {loading ? <AdminLoadingState>جارٍ تحميل المشاريع...</AdminLoadingState> :
      items.length === 0 ? <AdminEmptyState marker="01" title="ابدأ بإضافة أول مشروع" description="أضف عنوان المشروع ووصفه وصورة الغلاف. المشاريع المنشورة فقط ستظهر في الموقع." action={<AdminButton onClick={openNew} icon="＋">إنشاء مشروع</AdminButton>}/> :
      visibleItems.length === 0 ? <AdminEmptyState marker="02" title="لا توجد مشاريع مطابقة" description="غيّر عبارة البحث أو حالة النشر لعرض المشاريع." action={<AdminButton variant="outline" onClick={() => { setSearch(""); setStatusFilter("all"); }}>مسح التصفية</AdminButton>}/> :
      <div className="admin-project-grid">{visibleItems.map((project) => <article className="admin-project-card" key={project.id}>
        <div className="admin-project-image">{project.coverImageUrl ? <img src={project.coverImageUrl} alt={project.titleAr || project.titleFr} loading="lazy" decoding="async"/> : <span>لا توجد صورة غلاف</span>}<AdminStatusPill status={project.status} label={statusNames[project.status] || project.status}/></div>
        <div className="admin-project-card-body"><div className="admin-project-meta"><span>{categoryNames[project.category] || project.category}</span><time>{project.completedAt || "—"}</time></div>
          <h2>{project.titleAr || "مشروع بدون عنوان"}</h2><p>{project.titleFr || "لا يوجد عنوان بالفرنسية"}</p>
          <div className="admin-project-card-footer"><small>آخر تعديل: {formatAdminDate(project.updatedAt)}</small><div><button onClick={() => openEdit(project)}>تعديل</button>{project.status !== "archived" && <button onClick={() => archive(project)}>أرشفة</button>}</div></div>
        </div>
      </article>)}</div>}
    {modalOpen && <AdminModal title={editing ? "تعديل المشروع" : "مشروع جديد"} description="أكمل المعلومات المطلوبة ثم احفظ التغييرات." onClose={() => setModalOpen(false)} preventClose={busy}>
        <form className="admin-editor-form" onSubmit={save}>
          <div className="admin-form-section-title">المعلومات الأساسية</div>
          <div className="admin-form-grid">
            <AdminField label="العنوان بالعربية" htmlFor="project-title-ar" required><input id="project-title-ar" required maxLength={120} value={form.titleAr} onChange={(e) => change("titleAr", e.target.value)}/></AdminField>
            <AdminField label="العنوان بالفرنسية" htmlFor="project-title-fr" required><input id="project-title-fr" required maxLength={120} value={form.titleFr} onChange={(e) => change("titleFr", e.target.value)}/></AdminField>
            <AdminField label="تصنيف المشروع" htmlFor="project-category"><AdminSelect id="project-category" value={form.category} onChange={(value) => change("category", value)} options={Object.entries(categoryNames).map(([value,label]) => ({value,label}))} placeholder="اختر التصنيف" ariaLabel="تصنيف المشروع"/></AdminField>
            <AdminField label="الموقع" htmlFor="project-location"><input id="project-location" maxLength={140} value={form.location} onChange={(e) => change("location", e.target.value)} placeholder="المدينة أو الولاية"/></AdminField>
            <AdminField label="تاريخ الإنجاز" htmlFor="project-completed-at"><input id="project-completed-at" type="date" value={form.completedAt} onChange={(e) => change("completedAt", e.target.value)}/></AdminField>
            <AdminField label="ترتيب العرض" htmlFor="project-sort-order"><input id="project-sort-order" type="number" min={0} max={9999} value={form.sortOrder} onChange={(e) => change("sortOrder", Number(e.target.value))}/></AdminField>
          </div>
          <div className="admin-form-section-title">الملخص والوصف · العربية والفرنسية</div>
          <div className="admin-form-grid">
            <AdminField label="الملخص بالعربية" htmlFor="project-summary-ar"><textarea id="project-summary-ar" rows={2} maxLength={260} value={form.summaryAr} onChange={(e) => change("summaryAr", e.target.value)}/></AdminField>
            <AdminField label="Résumé en français" htmlFor="project-summary-fr"><textarea id="project-summary-fr" rows={2} maxLength={260} value={form.summaryFr} onChange={(e) => change("summaryFr", e.target.value)}/></AdminField>
            <AdminField label="الوصف بالعربية" htmlFor="project-description-ar"><textarea id="project-description-ar" rows={4} maxLength={2500} value={form.descriptionAr} onChange={(e) => change("descriptionAr", e.target.value)}/></AdminField>
            <AdminField label="Description en français" htmlFor="project-description-fr"><textarea id="project-description-fr" rows={4} maxLength={2500} value={form.descriptionFr} onChange={(e) => change("descriptionFr", e.target.value)}/></AdminField>
          </div>
          <div className="admin-form-section-title">صورة الغلاف</div>
          <div className="admin-cover-upload">
            {form.coverImageUrl && <img src={form.coverImageUrl} alt="معاينة صورة الغلاف"/>}
            <div><label className="admin-upload-button">{uploading ? "جارٍ الرفع..." : form.coverImageUrl ? "استبدال صورة الغلاف" : "رفع صورة الغلاف"}<input type="file" accept="image/jpeg,image/png,image/webp,image/avif" disabled={uploading || !isCloudinaryConfigured} onChange={uploadCover}/></label>
              <small>{isCloudinaryConfigured ? "JPG / PNG / WebP / AVIF · 8 ميغابايت كحد أقصى" : "أضف إعدادات رفع الصور لتمكين هذه الخاصية."}</small></div>
          </div>
          <div className="admin-form-grid admin-form-grid--bottom">
            <AdminField label="حالة النشر" htmlFor="project-status"><AdminSelect id="project-status" value={form.status} onChange={(value) => change("status", value as ProjectForm["status"])} options={[{value:"draft",label:"مسودة"},{value:"published",label:"منشور"},{value:"archived",label:"مؤرشف"}]} placeholder="اختر الحالة" ariaLabel="حالة النشر"/></AdminField>
            <AdminField label="الرابط المختصر للمشروع" htmlFor="project-slug"><input id="project-slug" maxLength={100} value={form.slug} onChange={(e) => change("slug", e.target.value)} placeholder="nom-du-projet"/></AdminField>
          </div>
          {message && <AdminFeedback message={message} tone={messageTone}/>}
          <div className="admin-modal-actions"><AdminButton type="button" variant="outline" onClick={() => setModalOpen(false)} disabled={busy}>إلغاء</AdminButton><AdminButton type="submit" loading={busy} loadingText="جارٍ الحفظ..." disabled={uploading} icon="↗">حفظ المشروع</AdminButton></div>
        </form>
    </AdminModal>}
  </div>;
}
