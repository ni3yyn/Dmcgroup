import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { arrayUnion, collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { logAdminActivity, formatAdminDate } from "../data";
import type { Enquiry, EnquiryStatus } from "../types";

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
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(300)), (snapshot) => {
      const next = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Enquiry);
      setItems(next);
      setLoading(false);
      setSelectedId((current) => current || searchParams.get("selected") || next[0]?.id || "");
    }, () => { setMessage("تعذر تحميل الطلبات. تحقق من قواعد Firestore."); setLoading(false); });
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

  async function changeStatus(status: EnquiryStatus) {
    if (!db || !selected || selected.status === status) return;
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(db, "enquiries", selected.id), { status, updatedAt: serverTimestamp() });
      await logAdminActivity("status_changed", "enquiry", selected.id, "تغيير حالة طلب " + selected.name + " إلى " + statusName(status));
    } catch { setMessage("تعذر تحديث حالة الطلب. حاول مجدداً."); }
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
    } catch { setMessage("تعذرت إضافة الملاحظة."); }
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
    URL.revokeObjectURL(url);
  }

  return <div className="admin-page">
    <div className="admin-page-heading">
      <div><span className="admin-kicker">CUSTOMER RELATIONSHIP</span><h1>الطلبات والاستفسارات</h1><p>تابع طلبات عروض الأسعار وسجل التواصل الداخلي لكل طلب.</p></div>
      <button className="admin-outline-button" onClick={exportCsv} disabled={!filtered.length}>↓ <span>تصدير CSV</span></button>
    </div>
    <div className="admin-toolbar">
      <label className="admin-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="ابحث بالاسم أو الهاتف أو الخدمة..." aria-label="بحث في الطلبات"/></label>
      <select className="admin-filter-select" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as EnquiryStatus | "all")} aria-label="تصفية حسب الحالة">
        {statuses.map((status) => <option key={status.value} value={status.value}>{status.label}</option>)}
      </select>
      <span className="admin-result-count">{filtered.length.toLocaleString("ar-DZ")} طلب</span>
    </div>
    {message && <div className="admin-inline-alert" role="alert">{message}</div>}
    {loading ? <div className="admin-loading-block"><span className="admin-loader"/>جارٍ تحميل الطلبات...</div> :
      <div className="admin-enquiries-layout">
        <section className="admin-panel admin-enquiry-list" aria-label="قائمة الطلبات">
          {filtered.length === 0 ? <div className="admin-empty-inline"><span className="admin-empty-mark">01</span><strong>لا توجد نتائج</strong><p>جرّب تغيير كلمات البحث أو حالة الطلب.</p></div> :
            filtered.map((item) => <button type="button" key={item.id} onClick={() => { setSelectedId(item.id); setSearchParams({ selected: item.id }); }} className={"admin-enquiry-row" + (item.id === selectedId ? " is-selected" : "")}>
              <span className="admin-enquiry-row-top"><strong>{item.name}</strong><time>{formatAdminDate(item.createdAt)}</time></span>
              <span className="admin-enquiry-row-meta">{item.company || item.phone} <i>·</i> {serviceNames[item.service] || item.service}</span>
              <span className={"admin-status-pill admin-status-pill--" + item.status}>{statusName(item.status)}</span>
            </button>)}
        </section>
        <section className="admin-panel admin-enquiry-detail">
          {!selected ? <div className="admin-empty-inline"><strong>اختر طلباً لعرض تفاصيله</strong></div> : <>
            <div className="admin-detail-heading"><div><span className="admin-kicker">ENQUIRY DETAILS / {selected.id.slice(0, 7).toUpperCase()}</span><h2>{selected.name}</h2><p>{selected.company || "طلب فردي"} · {formatAdminDate(selected.createdAt, true)}</p></div>
              <select value={selected.status} disabled={busy} onChange={(event) => changeStatus(event.target.value as EnquiryStatus)} aria-label="تغيير حالة الطلب" className={"admin-status-select admin-status-select--" + selected.status}>
                {statuses.filter((item) => item.value !== "all").map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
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
              <div className="admin-panel-heading"><div><span className="admin-kicker">PRIVATE NOTES</span><h3>ملاحظات داخلية</h3></div><span className="admin-muted-label">لا تظهر للعميل</span></div>
              {(selected.internalNotes || []).length === 0 ? <p className="admin-note-empty">لا توجد ملاحظات لهذا الطلب.</p> :
                <div className="admin-notes-list">{(selected.internalNotes || []).map((entry) => <article key={entry.id}><p>{entry.text}</p><small>{entry.author} · {formatAdminDate(entry.createdAt, true)}</small></article>)}</div>}
              <form className="admin-note-form" onSubmit={addNote}><textarea value={note} onChange={(event) => setNote(event.target.value)} rows={3} maxLength={1200} placeholder="أضف ملاحظة للفريق الداخلي..." aria-label="ملاحظة داخلية"/><button className="admin-primary-button" type="submit" disabled={busy || !note.trim()}>إضافة ملاحظة <span>↗</span></button></form>
            </div>
          </>}
        </section>
      </div>}
  </div>;
}

function ContactValue({ label, value, href }: { label: string; value: string; href?: string }) {
  return <div><span>{label}</span>{href ? <a href={href}>{value}</a> : <strong>{value}</strong>}</div>;
}

function statusName(status: string) {
  return ({ new: "جديد", in_progress: "قيد المتابعة", quoted: "تم التسعير", won: "مكتمل", lost: "غير متابع", archived: "مؤرشف" } as Record<string, string>)[status] || status;
}
function csvCell(value: string) {
  let safe = String(value ?? "");
  if (/^[=+\-@]/.test(safe)) safe = "'" + safe;
  return '"' + safe.replace(/"/g, '""') + '"';
}
