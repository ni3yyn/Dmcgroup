import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { Link } from "react-router-dom";
import { db } from "../../lib/firebase";
import type { AdminActivity, Enquiry, MediaItem, Project } from "../types";
import { formatAdminDate } from "../data";
import { AdminFeedback, AdminLoadingState, AdminPageHeading, AdminSectionHeading, AdminStatusPill } from "../components";

export default function OverviewPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [contentItems, setContentItems] = useState<Array<{ id: string; status: string }>>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!db) { setLoadError("إعداد قاعدة البيانات غير متاح حالياً."); setReady(true); return; }
    let pending = 5;
    const markReady = () => { pending -= 1; if (pending <= 0) setReady(true); };
    const fail = () => { setLoadError("تعذر تحميل بعض بيانات اللوحة. تحقق من صلاحيات Firestore."); markReady(); };
    const unsubs = [
      onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(120)),
        (snapshot) => { setEnquiries(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Enquiry)); markReady(); }, fail),
      onSnapshot(collection(db, "projects"),
        (snapshot) => { setProjects(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Project)); markReady(); }, fail),
      onSnapshot(collection(db, "content"),
        (snapshot) => { setContentItems(snapshot.docs.map((item) => ({ id: item.id, status: String(item.data().status || "draft") }))); markReady(); }, fail),
      onSnapshot(collection(db, "media"),
        (snapshot) => { setMedia(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as MediaItem)); markReady(); }, fail),
      onSnapshot(query(collection(db, "adminActivity"), orderBy("createdAt", "desc"), limit(7)),
        (snapshot) => { setActivity(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as AdminActivity)); markReady(); }, fail),
    ];
    return () => unsubs.forEach((unsubscribe) => unsubscribe());
  }, []);

  const newEnquiries = enquiries.filter((item) => item.status === "new").length;
  const activeEnquiries = enquiries.filter((item) => item.status === "in_progress" || item.status === "quoted").length;
  const publishedProjects = projects.filter((item) => item.status === "published").length;
  const publishedContent = publishedProjects + contentItems.filter((item) => item.status === "published").length;
  const publishedMedia = media.filter((item) => item.status === "published").length;

  const stats = [
    { label: "الاستفسارات المسجلة", value: enquiries.length, note: "أحدث 120 طلباً مستلماً", icon: "01", tone: "navy", to: "/admin/enquiries" },
    { label: "طلبات جديدة", value: newEnquiries, note: "تحتاج إلى مراجعة", icon: "02", tone: "gold", to: "/admin/enquiries" },
    { label: "طلبات قيد المتابعة", value: activeEnquiries, note: "قيد المعالجة أو التسعير", icon: "03", tone: "navy", to: "/admin/enquiries" },
    { label: "محتوى منشور", value: publishedContent, note: "مشاريع وأخبار ومقالات وإعلانات", icon: "04", tone: "gold", to: "/admin/projects" },
  ];

  return <div className="admin-page">
    <AdminPageHeading title="نظرة عامة" description="متابعة الطلبات والمحتوى المنشور من مكان واحد.">
      <div className="admin-heading-meta"><span className="admin-live-status"><i aria-hidden="true"/>بيانات مباشرة</span><time className="admin-date-stamp" dateTime={new Date().toISOString()}>{new Intl.DateTimeFormat("ar-DZ", { dateStyle: "full" }).format(new Date())}</time></div>
    </AdminPageHeading>
    {loadError && <AdminFeedback message={loadError} tone="error"/>}
    {!ready ? <AdminLoadingState>جارٍ تحميل مؤشرات اللوحة...</AdminLoadingState> :
      <section className="admin-stats-grid" aria-label="مؤشرات اللوحة">
        {stats.map((stat) => <Link to={stat.to} className={"admin-stat-card admin-stat-card--" + stat.tone} key={stat.label} aria-label={stat.label + ": " + stat.value.toLocaleString("ar-DZ")}>
          <div className="admin-stat-top"><span>{stat.label}</span><i aria-hidden="true">{stat.icon}</i></div>
          <strong>{stat.value.toLocaleString("ar-DZ")}</strong><small>{stat.note}</small><span className="admin-stat-hint">فتح القسم <b aria-hidden="true">↗</b></span>
        </Link>)}
      </section>}
    <div className="admin-overview-grid">
      <section className="admin-panel admin-overview-enquiries">
        <AdminSectionHeading title="أحدث الطلبات" description="آخر الطلبات الواردة من الموقع" action={<Link to="/admin/enquiries" className="admin-inline-link">عرض الكل <span>↗</span></Link>}/>
        {enquiries.length === 0 ? <div className="admin-empty-inline"><span className="admin-empty-mark">01</span><strong>لا توجد طلبات مستلمة بعد</strong><p>ستظهر هنا طلبات عروض الأسعار القادمة من الموقع.</p></div> :
          <div className="admin-recent-list">{enquiries.slice(0, 6).map((item) => <Link to={"/admin/enquiries?selected=" + item.id} className="admin-recent-row" key={item.id}>
            <span className="admin-recent-avatar">{item.name.trim().charAt(0) || "؟"}</span>
            <span className="admin-recent-copy"><strong>{item.name}</strong><small>{item.company || item.location || "طلب عبر الموقع"}</small></span>
            <AdminStatusPill status={item.status}/>
            <time>{formatAdminDate(item.createdAt)}</time>
          </Link>)}</div>}
      </section>
      <section className="admin-panel admin-quick-actions">
        <AdminSectionHeading title="إجراءات سريعة"/>
        <Link to="/admin/enquiries" className="admin-action-link"><span className="admin-action-number">01</span><span><strong>مراجعة الاستفسارات</strong><small>{newEnquiries} طلب جديد بانتظار المراجعة</small></span><b>↗</b></Link>
        <Link to="/admin/projects" className="admin-action-link"><span className="admin-action-number">02</span><span><strong>إدارة المحتوى والنشر</strong><small>إضافة خبر أو مشروع أو مقال جديد</small></span><b>↗</b></Link>
        <Link to="/admin/media" className="admin-action-link"><span className="admin-action-number">03</span><span><strong>رفع صور جديدة</strong><small>تنظيم الصور والنصوص البديلة</small></span><b>↗</b></Link>
      </section>
    </div>
    <section className="admin-panel admin-activity-panel">
      <AdminSectionHeading title="آخر التغييرات" description="آخر التعديلات التي تمت داخل اللوحة" action={<span className="admin-muted-label">سجل النشاط</span>}/>
      {activity.length === 0 ? <p className="admin-no-activity">سيظهر هنا سجل التغييرات عند إضافة أو تحديث الطلبات والمحتوى والوسائط.</p> :
        <div className="admin-activity-list">{activity.map((item) => <div className="admin-activity-row" key={item.id}>
          <i/><span><strong>{item.summary}</strong><small>{item.actor}</small></span><time>{formatAdminDate(item.createdAt, true)}</time>
        </div>)}</div>}
    </section>
  </div>;
}

