import { useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent } from "react";
import { useSearchParams } from "react-router-dom";
import { arrayUnion, collection, doc, limit, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where } from "firebase/firestore";
import { auth, db } from "../../lib/firebase";
import { restoreBrowserPushSubscription, enableBrowserPushNotifications, disableBrowserPushNotifications } from "../../lib/pushNotifications";
import { logAdminActivity, formatAdminDate } from "../data";
import { toDate } from "../types";
import type { Enquiry, EnquiryStatus } from "../types";
import { DEMO_ENQUIRY_BATCH_ID, deleteDemoEnquiries, seedDemoEnquiries } from "../demoEnquiries";
import { AdminButton, AdminFeedback, AdminPageHeading, AdminSearchInput, AdminSectionHeading, AdminSelect, AdminStats, AdminStatusPill } from "../components";
import { AdminEnquiriesSkeleton, AdminSkeleton } from "../components/AdminSkeletons";

const statuses: Array<{ value: EnquiryStatus | "all"; label: string }> = [
  { value: "all", label: "كل الطلبات" }, { value: "new", label: "جديد" },
  { value: "in_progress", label: "قيد المتابعة" }, { value: "quoted", label: "تم التسعير" },
  { value: "won", label: "مكتمل" }, { value: "lost", label: "غير متابع" }, { value: "archived", label: "مؤرشف" },
];
const serviceNames: Record<string, string> = {
  cleaning: "خدمات التنظيف", construction: "البناء وأشغال التهيئة",
  maintenance: "الصيانة والخدمات التقنية", "real-estate": "الخدمات العقارية",
};
const serviceOptions = [{ value: "all", label: "كل الخدمات" }, ...Object.entries(serviceNames).map(([value,label]) => ({ value,label }))];
const dateOptions = [{value:"all",label:"كل الفترات"},{value:"today",label:"اليوم"},{value:"7d",label:"آخر 7 أيام"},{value:"30d",label:"آخر 30 يوماً"}];
const noteTemplates = [
  { label:"تم الاتصال", text:"تم التواصل مع العميل هاتفياً." },
  { label:"بانتظار الرد", text:"تم إرسال رسالة، وبانتظار رد العميل." },
  { label:"طلب معلومات", text:"نحتاج إلى معلومات إضافية لتجهيز عرض السعر." },
  { label:"تم التسعير", text:"تم تجهيز عرض السعر وإرساله للعميل." },
];
type DateFilter = "all" | "today" | "7d" | "30d";
type SortOrder = "newest" | "oldest" | "name";
type LocaleFilter = "all" | "ar" | "fr";
const ENQUIRIES_PER_PAGE = 15;

function normalized(value: unknown) {
  return String(value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/\s+/g, " ").trim();
}
function timestamp(value: unknown) {
  return toDate(value)?.getTime() || 0;
}
function phoneForWhatsApp(phone: string) {
  const digits = phone.replace(/\D/g, "");
  if (phone.trim().startsWith("+") && digits.length >= 8) return digits;
  if (/^0[567]\d{8}$/.test(digits)) return "213" + digits.slice(1);
  if (digits.startsWith("213") && digits.length >= 11) return digits;
  return "";
}

export default function EnquiriesPage() {
  const [items, setItems] = useState<Enquiry[]>([]);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState(() => searchParams.get("selected") || "");
  const [modalOpen, setModalOpen] = useState(() => Boolean(searchParams.get("selected")));
  const modalCloseRef = useRef<HTMLButtonElement>(null);
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "all">("all");
  const [serviceFilter, setServiceFilter] = useState("all");
  const [dateFilter, setDateFilter] = useState<DateFilter>("all");
  const [localeFilter, setLocaleFilter] = useState<LocaleFilter>("all");
  const [sortOrder, setSortOrder] = useState<SortOrder>("newest");
  const [search, setSearch] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [messageTone, setMessageTone] = useState<"error" | "success" | "notice">("error");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [demoBusy, setDemoBusy] = useState(false);
  const [sheetsSyncBusy, setSheetsSyncBusy] = useState(false);
  const [sheetsSyncDone, setSheetsSyncDone] = useState(false);
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [demoSeeded, setDemoSeeded] = useState(false);

  useEffect(() => {
    let active = true;
    if (!auth?.currentUser) return;
    void restoreBrowserPushSubscription(() => auth!.currentUser!.getIdToken()).then((enabled) => {
      if (active) setPushEnabled(enabled);
    }).catch(() => {
      if (active) setPushEnabled(false);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!db) { setMessage("قاعدة البيانات غير متاحة حالياً."); setMessageTone("error"); setLoading(false); return; }
    const unsubscribeItems = onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(300)), (snapshot) => {
      const next = snapshot.docs.map((item) => ({ id:item.id, ...item.data() }) as Enquiry);
      setItems(next);
      setLoading(false);
    }, () => { setMessage("تعذر تحميل الطلبات. تحقق من قواعد Firestore."); setMessageTone("error"); setLoading(false); });
    const unsubscribeDemo = onSnapshot(
      query(collection(db, "enquiries"), where("demoBatchId", "==", DEMO_ENQUIRY_BATCH_ID), limit(1)),
      (snapshot) => setDemoSeeded(!snapshot.empty),
      () => setDemoSeeded(false),
    );
    return () => { unsubscribeItems(); unsubscribeDemo(); };
  }, []);

  useEffect(() => {
    const requested = searchParams.get("selected");
    if (!requested) {
      setModalOpen(false);
      setSelectedId("");
      return;
    }
    if (items.some((item) => item.id === requested)) {
      setSelectedId(requested);
      setModalOpen(true);
    } else if (!loading) {
      setModalOpen(false);
      setSelectedId("");
    }
  }, [searchParams, items, loading]);

  useEffect(() => {
    if (!modalOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.requestAnimationFrame(() => modalCloseRef.current?.focus());
    return () => { document.body.style.overflow = previousOverflow; };
  }, [modalOpen]);

  useEffect(() => {
    function onShortcut(event: KeyboardEvent) {
      const target = event.target;
      const typing = target instanceof HTMLElement && (target.isContentEditable || ["INPUT","TEXTAREA","SELECT"].includes(target.tagName));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".admin-enquiry-search input")?.focus();
      } else if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        document.querySelector<HTMLInputElement>(".admin-enquiry-search input")?.focus();
      } else if (event.key === "Escape" && modalOpen) {
        event.preventDefault();
        closeEnquiryModal();
      } else if (event.key === "Escape" && search && !typing) setSearch("");
    }
    window.addEventListener("keydown", onShortcut);
    return () => window.removeEventListener("keydown", onShortcut);
  }, [search, modalOpen]);

  const statusCounts = useMemo(() => ({
    all: items.length,
    new: items.filter((item) => item.status === "new").length,
    in_progress: items.filter((item) => item.status === "in_progress").length,
    quoted: items.filter((item) => item.status === "quoted").length,
    won: items.filter((item) => item.status === "won").length,
    lost: items.filter((item) => item.status === "lost").length,
    archived: items.filter((item) => item.status === "archived").length,
  }), [items]);

  const filtered = useMemo(() => {
    const term = normalized(search);
    const now = new Date();
    const dateStart = new Date(now);
    if (dateFilter === "today") dateStart.setHours(0,0,0,0);
    if (dateFilter === "7d") dateStart.setDate(dateStart.getDate() - 7);
    if (dateFilter === "30d") dateStart.setDate(dateStart.getDate() - 30);
    const next = items.filter((item) => {
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      const matchesService = serviceFilter === "all" || item.service === serviceFilter;
      const matchesLocale = localeFilter === "all" || item.locale === localeFilter;
      const created = timestamp(item.createdAt);
      const matchesDate = dateFilter === "all" || (created >= dateStart.getTime() && created <= now.getTime());
      const haystack = normalized([
        item.name,item.company,item.phone,item.email,item.location,item.details,serviceNames[item.service],
        item.locale === "ar" ? "العربية عربي" : "الفرنسية français",
        ...(item.internalNotes || []).map((entry) => entry.text),
      ].filter(Boolean).join(" "));
      return matchesStatus && matchesService && matchesLocale && matchesDate && (!term || haystack.includes(term));
    });
    return next.sort((a,b) => sortOrder === "name"
      ? a.name.localeCompare(b.name,"ar")
      : sortOrder === "oldest" ? timestamp(a.createdAt)-timestamp(b.createdAt) : timestamp(b.createdAt)-timestamp(a.createdAt));
  }, [items,statusFilter,serviceFilter,localeFilter,dateFilter,sortOrder,search]);

  useEffect(() => {
    setPage(1);
  }, [search,statusFilter,serviceFilter,localeFilter,dateFilter,sortOrder]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / ENQUIRIES_PER_PAGE));
  const currentPage = Math.min(page, pageCount);
  const pageStart = filtered.length ? (currentPage - 1) * ENQUIRIES_PER_PAGE + 1 : 0;
  const pageEnd = Math.min(currentPage * ENQUIRIES_PER_PAGE, filtered.length);
  const pageItems = filtered.slice(pageStart - 1, pageEnd);

  useEffect(() => {
    setPage((current) => Math.min(current, pageCount));
  }, [pageCount]);

  const selected = items.find((item) => item.id === selectedId) || null;

  useEffect(() => {
    if (!selectedId) return;
    const index = filtered.findIndex((item) => item.id === selectedId);
    if (index >= 0) setPage(Math.floor(index / ENQUIRIES_PER_PAGE) + 1);
  }, [selectedId, filtered]);
  const selectedIndex = filtered.findIndex((item) => item.id === selectedId);
  const sortedNotes = useMemo(() => [...(selected?.internalNotes || [])].sort((a,b) => timestamp(b.createdAt)-timestamp(a.createdAt)), [selected?.internalNotes]);

  function selectEnquiry(item: Enquiry) {
    setSelectedId(item.id);
    setModalOpen(true);
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.set("selected",item.id);
      return next;
    });
    setNote("");
    setMessage("");
  }

  function closeEnquiryModal() {
    setModalOpen(false);
    setSelectedId("");
    setNote("");
    setSearchParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("selected");
      return next;
    });
  }
  function selectByOffset(offset: number) {
    if (!filtered.length) return;
    const base = selectedIndex >= 0 ? selectedIndex : 0;
    const index = Math.max(0,Math.min(filtered.length-1,base+offset));
    const item = filtered[index];
    if (item) {
      setPage(Math.floor(index / ENQUIRIES_PER_PAGE) + 1);
      selectEnquiry(item);
    }
  }
  function handleListKeyDown(event: ReactKeyboardEvent<HTMLElement>) {
    if (!["ArrowDown","ArrowUp","Home","End"].includes(event.key)) return;
    event.preventDefault();
    const base = selectedIndex >= 0 ? selectedIndex : 0;
    const index = event.key === "Home" ? 0 : event.key === "End" ? filtered.length-1
      : Math.max(0,Math.min(filtered.length-1,base+(event.key === "ArrowDown" ? 1 : -1)));
    const item = filtered[index];
    if (item) {
      setPage(Math.floor(index / ENQUIRIES_PER_PAGE) + 1);
      selectEnquiry(item);
      window.requestAnimationFrame(() => {
        const buttons = Array.from(document.querySelectorAll<HTMLButtonElement>(".admin-enquiry-row"));
        buttons.find((button) => button.dataset.enquiryId === item.id)?.focus();
      });
    }
  }
  function clearFilters() {
    setSearch(""); setStatusFilter("all"); setServiceFilter("all"); setDateFilter("all"); setLocaleFilter("all"); setSortOrder("newest");
  }

  async function addDemoEnquiries() {
    if (!db || demoBusy) return;
    if (!window.confirm("ستُضاف 15 استفسارًا وهميًا إلى قاعدة البيانات لاختبار القائمة والتصفية والحالات والتواصل. لن تمثل هذه السجلات عملاء حقيقيين، وأرقامها وبريدها تجريبية. هل تريد المتابعة؟")) return;
    setDemoBusy(true);
    setMessage("");
    try {
      const result = await seedDemoEnquiries(db);
      if (result.alreadySeeded) {
        setDemoSeeded(true);
        setMessage("الاستفسارات التجريبية موجودة مسبقًا. لم تتم إضافة نسخ مكررة.");
        setMessageTone("notice");
        return;
      }
      try {
        await logAdminActivity("demo_enquiries_seeded", "enquiry", DEMO_ENQUIRY_BATCH_ID, "إضافة 15 استفسارًا تجريبيًا للمعاينة");
      } catch { /* Demo records remain available if activity logging is unavailable. */ }
      setSearch("");
      setStatusFilter("all");
      setServiceFilter("all");
      setDateFilter("all");
      setLocaleFilter("all");
      setSortOrder("newest");
      setPage(1);
      setMessage("تمت إضافة 15 استفسارًا تجريبيًا. جميعها موسومة بوضوح ويمكن حذفها بعد انتهاء الاختبار.");
      setMessageTone("success");
    } catch {
      setMessage("تعذرت إضافة الاستفسارات التجريبية. تحقق من الاتصال وقواعد Firestore ثم حاول مجددًا.");
      setMessageTone("error");
    } finally {
      setDemoBusy(false);
    }
  }

  async function removeDemoEnquiries() {
    if (!db || demoBusy) return;
    if (!window.confirm("سيتم حذف الاستفسارات التجريبية الـ15 التي أضافتها هذه الأداة فقط. لن تتأثر أي استفسارات حقيقية. هل تريد المتابعة؟")) return;
    setDemoBusy(true);
    setMessage("");
    try {
      const removed = await deleteDemoEnquiries(db);
      try {
        await logAdminActivity("demo_enquiries_removed", "enquiry", DEMO_ENQUIRY_BATCH_ID, "حذف " + removed + " استفسارًا تجريبيًا");
      } catch { /* Demo removal remains complete if activity logging is unavailable. */ }
      setPage(1);
      setMessage("تم حذف " + removed.toLocaleString("ar-DZ") + " استفسار تجريبي.");
      setMessageTone("success");
    } catch {
      setMessage("تعذر حذف الاستفسارات التجريبية. حاول مجددًا.");
      setMessageTone("error");
    } finally {
      setDemoBusy(false);
    }
  }

  async function toggleBrowserPushNotifications() {
    if (!auth?.currentUser || pushBusy) return;
    setPushBusy(true);
    setMessage("");
    try {
      if (pushEnabled) {
        const token = await auth.currentUser.getIdToken();
        await disableBrowserPushNotifications(token);
        setPushEnabled(false);
      } else {
        await enableBrowserPushNotifications(() => auth!.currentUser!.getIdToken());
        setPushEnabled(true);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذر تحديث إعدادات إشعارات الطلبات.");
      setMessageTone("error");
    } finally {
      setPushBusy(false);
    }
  }

  async function syncAllEnquiriesToSheet() {
    if (!auth?.currentUser || sheetsSyncBusy) return;
    setSheetsSyncBusy(true);
    setSheetsSyncDone(false);
    setMessage("");
    try {
      const token = await auth.currentUser.getIdToken();
      const response = await fetch("https://mail-api.dmcgroupe.com/api/google-sheets/sync-all", {
        method: "POST",
        headers: { "Authorization": "Bearer " + token, "Content-Type": "application/json" },
        body: JSON.stringify({}),
        cache: "no-store",
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok || result?.ok !== true) {
        throw new Error(typeof result.error === "string" ? result.error : "تعذرت مزامنة الطلبات.");
      }
      setSheetsSyncDone(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "تعذرت مزامنة الطلبات. تحقق من اتصال الخدمة وحاول مجددًا.");
      setMessageTone("error");
    } finally {
      setSheetsSyncBusy(false);
    }
  }

  async function changeStatus(status: EnquiryStatus) {
    if (!db || !selected || selected.status === status || busy) return;
    if (status === "archived" && !window.confirm("أرشفة هذا الطلب؟ سيبقى محفوظاً ويمكن عرضه مجدداً من تصفية الأرشيف.")) return;
    setBusy(true); setMessage("");
    try {
      await updateDoc(doc(db,"enquiries",selected.id),{status,updatedAt:serverTimestamp()});
      try { await logAdminActivity("status_changed","enquiry",selected.id,"تغيير حالة طلب "+selected.name+" إلى "+statusName(status)); }
      catch { /* The enquiry update remains successful if activity logging is unavailable. */ }
      setMessage("تم تحديث حالة الطلب إلى: "+statusName(status)+".");
      setMessageTone("success");
    } catch {
      setMessage("تعذر تحديث حالة الطلب. تحقق من الاتصال وحاول مجدداً.");
      setMessageTone("error");
    } finally { setBusy(false); }
  }

  async function addNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!db || !selected || !note.trim() || busy) return;
    setBusy(true); setMessage("");
    const noteText = note.trim().slice(0,1200);
    try {
      await updateDoc(doc(db,"enquiries",selected.id),{
        internalNotes:arrayUnion({id:crypto.randomUUID(),text:noteText,author:auth?.currentUser?.email||"admin",createdAt:new Date()}),
        updatedAt:serverTimestamp(),
      });
      try { await logAdminActivity("note_added","enquiry",selected.id,"إضافة ملاحظة داخلية لطلب "+selected.name); }
      catch { /* Notes are saved independently from the activity feed. */ }
      setNote(""); setMessage("تمت إضافة الملاحظة الداخلية."); setMessageTone("success");
    } catch {
      setMessage("تعذرت إضافة الملاحظة. لم يتم حذف النص الذي كتبته."); setMessageTone("error");
    } finally { setBusy(false); }
  }

  async function copyEnquirySummary() {
    if (!selected) return;
    const summary = [
      "الاسم: "+selected.name,"المؤسسة: "+(selected.company||"—"),"الهاتف: "+selected.phone,
      "البريد: "+selected.email,"الخدمة: "+(serviceNames[selected.service]||selected.service),
      "الموقع: "+selected.location,"اللغة: "+(selected.locale==="ar"?"العربية":"Français"),
      "الحالة: "+statusName(selected.status),"تاريخ الاستلام: "+formatAdminDate(selected.createdAt,true),
      "التفاصيل: "+selected.details,
      "الصور المرفقة: "+((selected.attachments || []).join("\n") || "لا توجد صور"),
    ].join("\n");
    try { await navigator.clipboard.writeText(summary); setMessage("تم نسخ بيانات الطلب كاملة."); setMessageTone("success"); }
    catch { setMessage("تعذر نسخ بيانات الطلب من هذا المتصفح."); setMessageTone("error"); }
  }

  function exportCsv() {
    const rows = [
      ["الاسم","المؤسسة","الهاتف","البريد","الخدمة","الموقع","التفاصيل","اللغة","الحالة","تاريخ الاستلام","عدد الملاحظات","عدد الصور"],
      ...filtered.map((item) => [
        item.name,item.company||"",item.phone,item.email,serviceNames[item.service]||item.service,item.location,item.details,
        item.locale==="ar"?"العربية":"Français",statusName(item.status),formatAdminDate(item.createdAt,true),String(item.internalNotes?.length||0),String(item.attachments?.length||0),
      ]),
    ];
    const csv = "\uFEFF"+rows.map((row)=>row.map(csvCell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const link = document.createElement("a");
    link.href=url;
    link.download="dmc-enquiries-"+new Date().toISOString().slice(0,10)+".csv";
    link.click();
    window.setTimeout(()=>URL.revokeObjectURL(url),1000);
  }

  const quickStatuses = [
    {status:"in_progress" as EnquiryStatus,label:"بدء المتابعة",className:"is-follow-up"},
    {status:"quoted" as EnquiryStatus,label:"تم إرسال التسعير",className:"is-quoted"},
    {status:"won" as EnquiryStatus,label:"إتمام الطلب",className:"is-won"},
  ];

  return <div className="admin-page admin-enquiries-page">
    <AdminPageHeading title="الطلبات والاستفسارات" description="مساحة متابعة عملية لفرز الطلبات والتواصل مع أصحابها وتوثيق كل خطوة.">
      <AdminButton variant={demoSeeded ? "quiet" : "outline"} onClick={demoSeeded ? removeDemoEnquiries : addDemoEnquiries}
        loading={demoBusy} loadingText={demoSeeded ? "جارٍ الحذف..." : "جارٍ تجهيز البيانات..."} icon={demoSeeded ? "×" : "+"}>
        {demoSeeded ? "حذف الاستفسارات التجريبية" : "إضافة 15 استفسارًا تجريبيًا"}
      </AdminButton>
      <AdminButton variant={pushEnabled ? "primary" : "outline"} onClick={toggleBrowserPushNotifications}
        loading={pushBusy} loadingText={pushEnabled ? "جارٍ الإيقاف..." : "جارٍ التفعيل..."}
        disabled={loading || !auth?.currentUser} icon={pushEnabled ? "✓" : "🔔"}>
        {pushEnabled ? "إيقاف الإشعارات" : "تفعيل الإشعارات"}
      </AdminButton>
      <AdminButton variant={sheetsSyncDone ? "primary" : "outline"} onClick={syncAllEnquiriesToSheet}
        loading={sheetsSyncBusy} loadingText="جارٍ المزامنة..." disabled={loading || !auth?.currentUser}
        icon={sheetsSyncDone ? "✓" : "↻"}>
        {sheetsSyncDone ? "تمت المزامنة" : "مزامنة الطلبات"}
      </AdminButton>
      <AdminButton variant="outline" onClick={exportCsv} disabled={loading || !filtered.length} icon="↓">تصدير الطلبات</AdminButton>
    </AdminPageHeading>

    <AdminStats ariaLabel="ملخص الطلبات" items={[
      { label: "إجمالي الطلبات", value: statusCounts.all.toLocaleString("ar-DZ"), note: "ضمن آخر ٣٠٠ طلب مستلم", active: statusFilter === "all", onClick: () => setStatusFilter("all") },
      { label: "تحتاج إلى رد", value: statusCounts.new.toLocaleString("ar-DZ"), note: "طلبات جديدة", active: statusFilter === "new", onClick: () => setStatusFilter("new") },
      { label: "قيد المتابعة", value: statusCounts.in_progress.toLocaleString("ar-DZ"), note: "متابعة جارية", active: statusFilter === "in_progress", onClick: () => setStatusFilter("in_progress") },
      { label: "بانتظار قرار العميل", value: statusCounts.quoted.toLocaleString("ar-DZ"), note: "تم إرسال عرض السعر", active: statusFilter === "quoted", onClick: () => setStatusFilter("quoted") },
    ]} loading={loading}/>

    <div className="admin-enquiry-tools">
      <div className="admin-enquiry-search-line">
        <AdminSearchInput className="admin-enquiry-search" value={search} onChange={setSearch}
          placeholder="ابحث بالاسم أو الهاتف أو المؤسسة أو تفاصيل الطلب..." label="بحث في جميع بيانات الطلبات"/>
        <span className="admin-enquiry-shortcut" aria-hidden="true">/</span>
      </div>
      <AdminSelect value={serviceFilter} onChange={setServiceFilter} options={serviceOptions} placeholder="كل الخدمات" ariaLabel="تصفية حسب الخدمة" className="admin-enquiry-filter"/>
      <AdminSelect value={dateFilter} onChange={(value)=>setDateFilter(value as DateFilter)} options={dateOptions} placeholder="كل الفترات" ariaLabel="تصفية حسب تاريخ الاستلام" className="admin-enquiry-filter"/>
      <AdminSelect value={localeFilter} onChange={(value)=>setLocaleFilter(value as LocaleFilter)}
        options={[{value:"all",label:"كل اللغات"},{value:"ar",label:"العربية"},{value:"fr",label:"Français"}]}
        placeholder="كل اللغات" ariaLabel="تصفية حسب لغة الطلب" className="admin-enquiry-filter"/>
      <AdminSelect value={sortOrder} onChange={(value)=>setSortOrder(value as SortOrder)}
        options={[{value:"newest",label:"الأحدث أولاً"},{value:"oldest",label:"الأقدم أولاً"},{value:"name",label:"ترتيب الاسم"}]}
        placeholder="ترتيب العرض" ariaLabel="ترتيب الطلبات" className="admin-enquiry-filter"/>
      <div className="admin-enquiry-result-tools">
        <span className="admin-result-count">{loading ? <AdminSkeleton className="admin-skeleton--line admin-skeleton--count"/> : `${filtered.length.toLocaleString("ar-DZ")} من ${items.length.toLocaleString("ar-DZ")} طلب`}</span>
        {(search||statusFilter!=="all"||serviceFilter!=="all"||dateFilter!=="all"||localeFilter!=="all"||sortOrder!=="newest")&&
          <button type="button" className="admin-enquiry-clear-filters" onClick={clearFilters}>مسح الفلاتر</button>}
      </div>
    </div>

    <div className="admin-filter-chips admin-enquiry-status-filters" role="group" aria-label="تصفية الطلبات حسب الحالة">
      {statuses.map((status)=><button key={status.value} type="button" className={statusFilter===status.value?"is-active":""}
        aria-pressed={statusFilter===status.value} onClick={()=>setStatusFilter(status.value)}>
        <span>{status.label}</span><small>{loading ? <AdminSkeleton className="admin-skeleton--line admin-skeleton--chip-count"/> : statusCounts[status.value].toLocaleString("ar-DZ")}</small>
      </button>)}
    </div>

    {message&&!modalOpen&&<AdminFeedback message={message} tone={messageTone}/>} 
    {loading ? <AdminEnquiriesSkeleton/> :
      <>
        <section className="admin-enquiry-results" aria-label="قائمة الطلبات">
          <div className="admin-enquiry-table">
            <div className="admin-enquiry-table-head" aria-hidden="true">
              <span>العميل والطلب</span><span>الخدمة والموقع</span><span>بيانات التواصل</span><span>الحالة</span><span>تاريخ الاستلام</span>
            </div>
            {filtered.length===0?<div className="admin-empty-inline admin-enquiry-empty">
              <span className="admin-empty-mark">01</span><strong>{items.length?"لا توجد نتائج مطابقة":"لا توجد طلبات بعد"}</strong>
              <p>{items.length?"جرّب توسيع الفلاتر أو البحث بعبارة أخرى.":"ستظهر هنا طلبات عروض الأسعار فور إرسالها من الموقع."}</p>
              {items.length>0&&<button type="button" className="admin-text-button" onClick={clearFilters}>عرض جميع الطلبات</button>}
            </div>:<div className="admin-enquiry-rows" onKeyDown={handleListKeyDown}>
              {pageItems.map((item)=><button type="button" key={item.id} data-enquiry-id={item.id}
                onClick={()=>selectEnquiry(item)}
                className={"admin-enquiry-row"+(item.id===selectedId?" is-selected":"")+(item.status==="new"?" is-new":"")}
                aria-haspopup="dialog" aria-controls="admin-enquiry-dialog">
                <span className="admin-enquiry-row-client">
                  <span className="admin-enquiry-row-avatar" aria-hidden="true">{(item.name||"؟").trim().slice(0,1)}</span>
                  <span className="admin-enquiry-row-client-copy">
                    <strong>{item.name||"بدون اسم"}</strong>
                    <small>{item.company||"عميل فردي"}</small>
                    {item.details&&<span className="admin-enquiry-row-excerpt" dir="auto">{item.details}</span>}
                  </span>
                </span>
                <span className="admin-enquiry-row-service">
                  <strong>{serviceNames[item.service]||item.service}</strong>
                  <small>{item.location||"الموقع غير محدد"}</small>
                </span>
                <span className="admin-enquiry-row-contact">
                  <strong dir="auto">{item.phone}</strong>
                  <small dir="auto">{item.email||"لا يوجد بريد إلكتروني"}</small>
                </span>
                <span className="admin-enquiry-row-state">
                  {item.isDemo && <small className="admin-enquiry-demo-tag">تجريبي</small>}
                  <AdminStatusPill status={item.status}/>
                  {item.internalNotes?.length?<small>▤ {item.internalNotes.length.toLocaleString("ar-DZ")} ملاحظات</small>:null}
                  {item.attachments?.length?<small>▧ {item.attachments.length.toLocaleString("ar-DZ")} صور</small>:null}
                </span>
                <span className="admin-enquiry-row-date">
                  <time title={formatAdminDate(item.createdAt,true)}>{formatAdminDate(item.createdAt)}</time>
                  <small>{item.locale==="ar"?"العربية":"Français"}</small>
                </span>
              </button>)}
            </div>}
          </div>
          {filtered.length > 0 && <nav className="admin-enquiry-pagination" aria-label="التنقل بين صفحات الطلبات">
            <span>عرض {pageStart.toLocaleString("ar-DZ")}–{pageEnd.toLocaleString("ar-DZ")} من {filtered.length.toLocaleString("ar-DZ")} · 15 طلبًا في الصفحة</span>
            <div className="admin-enquiry-page-buttons">
              <button type="button" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>السابق</button>
              {Array.from({ length: pageCount }, (_, index) => index + 1).map((pageNumber) =>
                <button key={pageNumber} type="button" onClick={() => setPage(pageNumber)}
                  aria-current={currentPage === pageNumber ? "page" : undefined}>
                  {pageNumber.toLocaleString("ar-DZ")}
                </button>
              )}
              <button type="button" onClick={() => setPage(Math.min(pageCount, currentPage + 1))} disabled={currentPage === pageCount}>التالي</button>
            </div>
          </nav>}
        </section>

        {modalOpen&&selected&&<div className="admin-modal-backdrop admin-enquiry-backdrop" role="presentation"
          onMouseDown={(event)=>{if(event.target===event.currentTarget)closeEnquiryModal();}}>
          <section className="admin-enquiry-modal" id="admin-enquiry-dialog" role="dialog" aria-modal="true"
            aria-labelledby="admin-enquiry-dialog-title" dir="rtl">
            <div className="admin-enquiry-modal-topbar">
              <span>تفاصيل الاستفسار {selected.isDemo && <small className="admin-enquiry-demo-tag">بيانات تجريبية</small>}</span>
              <div>
                <small>{selectedIndex>=0?"الطلب "+(selectedIndex+1)+" من "+filtered.length:"طلب محدد"}</small>
                <button ref={modalCloseRef} type="button" className="admin-close-button" onClick={closeEnquiryModal}
                  aria-label="إغلاق التفاصيل">×</button>
              </div>
            </div>
            <div className="admin-enquiry-modal-content">
              {message&&<AdminFeedback message={message} tone={messageTone}/>}
              <div className="admin-detail-heading">
                <div className="admin-detail-title">
                  <div className="admin-detail-name-line"><h2 id="admin-enquiry-dialog-title">{selected.name||"طلب بدون اسم"}</h2><AdminStatusPill status={selected.status}/></div>
                  <p>{selected.company||"طلب فردي"} <i>·</i> استُلم {formatAdminDate(selected.createdAt,true)}</p>
                </div>
                <div className="admin-detail-heading-actions">
                  <AdminSelect value={selected.status} disabled={busy} onChange={(value)=>changeStatus(value as EnquiryStatus)}
                    ariaLabel="تغيير حالة الطلب" placeholder="تغيير الحالة"
                    className={"admin-status-select admin-status-select--"+selected.status}
                    options={statuses.filter((item)=>item.value!=="all")}/>
                  <button type="button" className="admin-enquiry-copy-all" onClick={copyEnquirySummary} title="نسخ جميع بيانات الطلب">نسخ البيانات</button>
                </div>
              </div>
              {!filtered.some((item)=>item.id===selected.id)&&<div className="admin-enquiry-outside-filter" role="status">
                هذا الطلب خارج الفلاتر الحالية، لكنه ما زال محدداً. <button type="button" onClick={clearFilters}>إظهار الطلب ضمن القائمة</button>
              </div>}
              <div className="admin-enquiry-record-nav">
                <span>{selectedIndex>=0?"الطلب "+(selectedIndex+1)+" من "+filtered.length:"طلب محدد"}</span>
                <div><button type="button" onClick={()=>selectByOffset(-1)} disabled={selectedIndex<=0} aria-label="الطلب السابق">السابق</button>
                  <button type="button" onClick={()=>selectByOffset(1)} disabled={selectedIndex<0||selectedIndex>=filtered.length-1} aria-label="الطلب التالي">التالي</button></div>
              </div>
              <div className="admin-enquiry-quick-status">
                <span>تحديث سريع للحالة</span>
                {quickStatuses.filter((item)=>item.status!==selected.status).map((item)=>
                  <button key={item.status} type="button" className={item.className} onClick={()=>changeStatus(item.status)} disabled={busy}>{item.label}</button>)}
                {selected.status!=="archived"&&<button type="button" className="is-archive" onClick={()=>changeStatus("archived")} disabled={busy}>أرشفة</button>}
              </div>
              <div className="admin-contact-grid">
                <ContactValue label="رقم الهاتف" value={selected.phone} href={"tel:"+selected.phone} whatsappPhone={phoneForWhatsApp(selected.phone)}/>
                <ContactValue label="البريد الإلكتروني" value={selected.email} href={selected.email?"mailto:"+selected.email:undefined}/>
                <ContactValue label="نوع الخدمة" value={serviceNames[selected.service]||selected.service}/>
                <ContactValue label="موقع المشروع" value={selected.location||"—"}/>
                <ContactValue label="لغة الطلب" value={selected.locale==="ar"?"العربية":"Français"}/>
                <ContactValue label="المؤسسة" value={selected.company||"عميل فردي"}/>
              </div>
              {(selected.attachments || []).length > 0 && <section className="admin-enquiry-attachments" aria-label="الصور المرفقة">
                <div className="admin-enquiry-attachments-heading">
                  <h3>الصور المرفقة</h3><span>{selected.attachments?.length.toLocaleString("ar-DZ")} صور</span>
                </div>
                <div className="admin-enquiry-attachments-grid">
                  {selected.attachments?.map((url,index)=><a key={url} href={url} target="_blank" rel="noreferrer" title={"فتح الصورة "+(index+1)}>
                    <img src={url} alt={"صورة مرفقة "+(index+1)} loading="lazy" decoding="async"/>
                    <span>الصورة {index+1} ↗</span>
                  </a>)}
                </div>
              </section>}
              <div className="admin-enquiry-message">
                <div className="admin-enquiry-message-heading"><span className="admin-field-label">تفاصيل الطلب</span><small>{selected.details.length.toLocaleString("ar-DZ")} حرف</small></div>
                <p dir="auto">{selected.details||"لم يضف العميل تفاصيل إضافية."}</p>
              </div>
              <div className="admin-notes-section">
                <AdminSectionHeading title="ملاحظات داخلية" level="h3"
                  action={<span className="admin-muted-label">{sortedNotes.length.toLocaleString("ar-DZ")} ملاحظة · لا تظهر للعميل</span>}/>
                {sortedNotes.length===0?<p className="admin-note-empty">لا توجد ملاحظات لهذا الطلب. سجّل المكالمات والمتابعات هنا ليطّلع عليها الفريق.</p>:
                  <div className="admin-notes-list">{sortedNotes.map((entry)=><article key={entry.id}>
                    <p dir="auto">{entry.text}</p><small>{entry.author} <i>·</i> {formatAdminDate(entry.createdAt,true)}</small>
                  </article>)}</div>}
                <div className="admin-note-templates" aria-label="قوالب ملاحظات سريعة">
                  <span>إضافة سريعة:</span>
                  {noteTemplates.map((template)=><button type="button" key={template.label}
                    onClick={()=>setNote((current)=>(current.trim()?current.trim()+"\n":"")+template.text)} disabled={busy}>{template.label}</button>)}
                </div>
                <form className="admin-note-form" onSubmit={addNote}>
                  <div className="admin-note-input-wrap">
                    <textarea value={note} onChange={(event)=>setNote(event.target.value)} onKeyDown={(event)=>{
                      if((event.ctrlKey||event.metaKey)&&event.key==="Enter"&&note.trim()&&!busy){event.preventDefault();event.currentTarget.form?.requestSubmit();}
                    }} rows={3} maxLength={1200} placeholder="سجّل نتيجة مكالمة أو خطوة المتابعة التالية..."
                      aria-label="ملاحظة داخلية" aria-describedby="admin-note-help"/>
                    <div className="admin-note-input-meta"><small id="admin-note-help">Ctrl + Enter للإضافة · ملاحظات الفريق فقط</small><small>{note.length.toLocaleString("ar-DZ")} / ١٢٠٠</small></div>
                  </div>
                  <AdminButton type="submit" loading={busy} loadingText="جارٍ الإضافة..." disabled={!note.trim()||busy} icon="↗">إضافة ملاحظة</AdminButton>
                </form>
              </div>
            </div>
          </section>
        </div>}
      </>}
  </div>;
}

function ContactValue({label,value,href,whatsappPhone}:{label:string;value:string;href?:string;whatsappPhone?:string}) {
  const [copied,setCopied]=useState(false);
  useEffect(()=>{
    if(!copied)return;
    const timer=window.setTimeout(()=>setCopied(false),1500);
    return ()=>window.clearTimeout(timer);
  },[copied]);
  async function copyValue() {
    if(!value||value==="—")return;
    try{await navigator.clipboard.writeText(value);setCopied(true);}catch{setCopied(false);}
  }
  return <div className="admin-contact-item">
    <span>{label}</span><div className="admin-contact-value">
      {href?<a href={href} dir="auto">{value||"—"}</a>:<strong dir="auto">{value||"—"}</strong>}
      {whatsappPhone && <a className="admin-contact-whatsapp" href={"https://wa.me/"+whatsappPhone}
        target="_blank" rel="noopener noreferrer" aria-label="فتح محادثة WhatsApp" title="WhatsApp">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M20.4 11.7a8.4 8.4 0 0 1-12.4 7.4L3 20.4l1.3-4.8a8.4 8.4 0 1 1 16.1-3.9Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/>
          <path d="M8.2 7.5c-.2.3-.5.8-.5 1.3 0 .9.8 2.1 1.8 3.1 1.1 1.1 2.3 1.8 3.2 1.8.5 0 .9-.2 1.3-.5l.7-1-2-1.1-.8.8c-.8-.4-1.5-.9-1.9-1.7l.7-.8-1-2-1.5.1Z" fill="currentColor"/>
        </svg>
      </a>}
      <button type="button" onClick={copyValue} disabled={!value||value==="—"} aria-label={"نسخ "+label}>{copied?"تم النسخ ✓":"نسخ"}</button>
    </div>
  </div>;
}

function statusName(status:string) {
  return ({new:"جديد",in_progress:"قيد المتابعة",quoted:"تم التسعير",won:"مكتمل",lost:"غير متابع",archived:"مؤرشف"} as Record<string,string>)[status]||status;
}
function csvCell(value:string) {
  let safe=String(value??"");
  if(/^[=+\-@]/.test(safe))safe="'"+safe;
  return '"'+safe.replace(/"/g,'""')+'"';
}
