import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { arrayUnion, collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { logAdminActivity, formatAdminDate } from "../data";
import type { Enquiry, EnquiryStatus } from "../types";
import { AdminButton, AdminFeedback, AdminLoadingState, AdminPageHeading, AdminSearchInput, AdminSectionHeading, AdminSelect, AdminStatusPill } from "../components";

const statuses: Array<{ value: EnquiryStatus | "all"; label: string }> = [
  { value: "all", label: "كل الطلبات" },
  { value: "new", label: "جديد" },
  { value: "in_progress", label: "قيد المتابعة" },
  { value: "quoted", label: "تم التسعير" },
  { value: "won", label: "مكتمل" },
  { value: "lost", label: "غير متابع" },
  { value: "archived", label: "مؤرشف" },
];

const serviceNames: Record<string, string> = {
  cleaning: "خدمات التنظيف", construction: "البناء وأشغال التهيئة",
  maintenance: "الصيانة والخدمات التقنية", "real-estate": "الخدمات العقارية",
};

export default function EnquiriesPage() {
  const [items, setItems] = useState<Enquiry[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(() => searchParams.get("selected") || "");
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success">("error");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    return onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(300)), (snapshot) => {
      const next = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Enquiry);
      setItems(next);
      setLoading(false);
      setSelectedId((current) => current || searchParams.get("selected") || next[0]?.id || "");
    }, () => { setMessage("تعذر تحميل الطلبات. تحقق من قواعد Firestore."); setMessageTone("error"); setLoading(false); });
  }, []);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return items.filter((item) => {
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const haystack = [item.name, item.company, item.phone, item.email, item.location, item.details, serviceNames[item.service]]
        .filter(Boolean).join(" ").toLocaleLowerCase();
      return matchesStatus && (!term || haystack.includes(term));
    });
  }, [items, statusFilter, search]);

  const selected = items.find((item) => item.id === selectedId) || null;
  const statusCounts = useMemo(() => ({
    all: items.length,
    new: items.filter((item) => item.status === "new").length,
    in_progress: items.filter((item) => item.status === "in_progress").length,
    quoted: items.filter((item) => item.status === "quoted").length,
    won: items.filter((item) => item.status === "won").length,
    lost: items.filter((item) => item.status === "lost").length,
    archived: items.filter((item) => item.status === "archived").length,
  }), [items]);

  async function changeStatus(status: EnquiryStatus) {
    if (!db || !selected || selected.status === status) return;
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(db, "enquiries", selected.id), { status, updatedAt: serverTimestamp() });
      await logAdminActivity("status_changed", "enquiry", selected.id, "تغيير حالة طلب " + selected.name + " إلى " + statusName(status));
      setMessage("تم تحديث حالة الطلب بنجاح.");
      setMessageTone("success");
    } catch { setMessage("تعذر تحديث حالة الطلب. حاول مجدداً."); setMessageTone("error"); }
    finally { setBusy(false); }
  }

  async function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !selected || !note.trim()) return;
    setBusy(true); setMessage("");
    const noteText = note.trim().slice(0, 1200);
    try {
      await updateDoc(doc(db, "enquiries", selected.id), {
        internalNotes: arrayUnion({
          id: crypto.randomUUID(), text: noteText,
          author: auth?.currentUser?.email || "admin", createdAt: new Date(),
        }),
        updatedAt: serverTimestamp(),
      });
      await logAdminActivity("note_added", "enquiry", selected.id, "إضافة ملاحظة داخلية لطلب " + selected.name);
      setNote("");
      setMessage("تمت إضافة الملاحظة الداخلية.");
      setMessageTone("success");
    } catch { setMessage("تعذرت إضافة الملاحظة."); setMessageTone("error"); }
    finally { setBusy(false); }
  }

  function exportCsv() {
    const rows = [
      ["الاسم", "المؤسسة", "الهاتف", "البريد", "الخدمة", "الموقع", "التفاصيل", "الحالة", "تاريخ الاستلام"],
      ...filtered.map((item) => [
        item.name, item.company || "", item.phone, item.email, serviceNames[item.service] || item.service,
        item.location, item.details, statusName(item.status), formatAdminDate(item.createdAt, true),
      ]),
    ];
    const csv = "\uFEFF" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url; link.download = "dmc-enquiries.csv"; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return <div className="admin-page">
    <AdminPageHeading title="الطلبات والاستفسارات" description="تابع طلبات عروض الأسعار وسجل التواصل الداخلي لكل طلب.">
      <AdminButton variant="outline" onClick={exportCsv} disabled={!filtered.length} icon="↓">تصدير CSV</AdminButton>
    </AdminPageHeading>
    <div className="admin-toolbar">
      <AdminSearchInput value={search} onChange={setSearch} placeholder="ابحث بالاسم أو الهاتف أو الخدمة..." label="بحث في الطلبات"/>
      <span className="admin-result-count">{filtered.length.toLocaleString("ar-DZ")} من {items.length.toLocaleString("ar-DZ")} طلب</span>
    </div>
    <div className="admin-filter-chips" role="group" aria-label="تصفية الطلبات حسب الحالة">
      {statuses.map((status) => <button key={status.value} type="button" className={statusFilter === status.value ? "is-active" : ""} aria-pressed={statusFilter === status.value} onClick={() => setStatusFilter(status.value)}><span>{status.label}</span><small>{statusCounts[status.value]}</small></button>)}
    </div>
    {message && <AdminFeedback message={message} tone={messageTone}/>}
    {loading ? <AdminLoadingState>جارٍ تحميل الطلبات...</AdminLoadingState> :
      <div className="admin-enquiries-layout">
        <section className="admin-panel admin-enquiry-list" aria-label="قائمة الطلبات">
          {filtered.length === 0 ? <div className="admin-empty-inline"><span className="admin-empty-mark">01</span><strong>لا توجد نتائج</strong><p>جرّب تغيير كلمات البحث أو حالة الطلب.</p><button type="button" className="admin-text-button" onClick={() => { setSearch(""); setStatusFilter("all"); }}>مسح عوامل التصفية</button></div> :
            filtered.map((item) => <button type="button" key={item.id} onClick={() => { setSelectedId(item.id); setSearchParams({ selected: item.id }); }} className={"admin-enquiry-row" + (item.id === selectedId ? " is-selected" : "")} aria-pressed={item.id === selectedId}>
              <span className="admin-enquiry-row-top"><strong>{item.name}</strong><time>{formatAdminDate(item.createdAt)}</time></span>
              <span className="admin-enquiry-row-meta">{item.company || item.phone} <i>·</i> {serviceNames[item.service] || item.service}</span>
              <AdminStatusPill status={item.status}/>
            </button>)}
        </section>
        <section className="admin-panel admin-enquiry-detail">
          {!selected ? <div className="admin-empty-inline"><strong>اختر طلباً لعرض تفاصيله</strong></div> : <>
            <div className="admin-detail-heading"><div><h2>{selected.name}</h2><p>{selected.company || "طلب فردي"} · {formatAdminDate(selected.createdAt, true)}</p></div>
              <AdminSelect
                value={selected.status}
                disabled={busy}
                onChange={(value) => changeStatus(value as EnquiryStatus)}
                ariaLabel="تغيير حالة الطلب"
                placeholder="تغيير الحالة"
                className={"admin-status-select admin-status-select--" + selected.status}
                options={statuses.filter((item) => item.value !== "all")}
              />
            </div>
            <div className="admin-contact-grid">
              <ContactValue label="رقم الهاتف" value={selected.phone} href={"tel:" + selected.phone}/>
              <ContactValue label="البريد الإلكتروني" value={selected.email} href={"mailto:" + selected.email}/>
              <ContactValue label="نوع الخدمة" value={serviceNames[selected.service] || selected.service}/>
              <ContactValue label="موقع المشروع" value={selected.location}/>
              <ContactValue label="لغة الطلب" value={selected.locale === "ar" ? "العربية" : "Français"}/>
            </div>
            <div className="admin-enquiry-message"><span className="admin-field-label">تفاصيل الطلب</span><p>{selected.details}</p></div>
            <div className="admin-notes-section">
              <AdminSectionHeading title="ملاحظات داخلية" level="h3" action={<span className="admin-muted-label">لا تظهر للعميل</span>}/>
              {(selected.internalNotes || []).length === 0 ? <p className="admin-note-empty">لا توجد ملاحظات لهذا الطلب.</p> :
                <div className="admin-notes-list">{(selected.internalNotes || []).map((entry) => <article key={entry.id}><p>{entry.text}</p><small>{entry.author} · {formatAdminDate(entry.createdAt, true)}</small></article>)}</div>}
              <form className="admin-note-form" onSubmit={addNote}><div className="admin-note-input-wrap"><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1200} placeholder="أضف ملاحظة للفريق الداخلي..." aria-label="ملاحظة داخلية"/><small>{note.length.toLocaleString("ar-DZ")} / ١٢٠٠</small></div><AdminButton type="submit" loading={busy} loadingText="جارٍ الإضافة..." disabled={!note.trim()} icon="↗">إضافة ملاحظة</AdminButton></form>
            </div>
          </>}
        </section>
      </div>}
  </div>;
}

function ContactValue({ label, value, href }: { label: string; value: string; href?: string }) {
  const [copied, setCopied] = useState(false);
  async function copyValue() {
    try { await navigator.clipboard.writeText(value); setCopied(true); window.setTimeout(() => setCopied(false), 1600); }
    catch { setCopied(false); }
  }
  return <div><span>{label}</span><div className="admin-contact-value">{href ? <a href={href} dir="auto">{value}</a> : <strong dir="auto">{value}</strong>}<button type="button" onClick={copyValue} aria-label={"نسخ " + label}>{copied ? "تم النسخ" : "نسخ"}</button></div></div>;
}

function statusName(status: string) {
  return ({ new: "جديد", in_progress: "قيد المتابعة", quoted: "تم التسعير", won: "مكتمل", lost: "غير متابع", archived: "مؤرشف" } as Record<string, string>)[status] || status;
}
function csvCell(value: string) {
  let safe = String(value ?? "");
  if (/^[=+\-@]/.test(safe)) safe = "'" + safe;
  return '"' + safe.replace(/"/g, '""') + '"';
}
