import { useEffect, useState } from "react";
import { collection, limit, onSnapshot, orderBy, query } from "firebase/firestore";
import { Link } from "react-router-dom";
import { db } from "../../lib/firebase";
import type { AdminActivity, Enquiry, MediaItem, Project } from "../types";
import { formatAdminDate } from "../data";

export default function OverviewPage() {
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [media, setMedia] = useState<MediaItem[]>([]);
  const [activity, setActivity] = useState<AdminActivity[]>([]);
  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    if (!db) return;
    let pending = 4;
    const markReady = () => { pending -= 1; if (pending <= 0) setReady(true); };
    const fail = () => { setLoadError("تعذر تحميل بعض بيانات اللوحة. تحقق من صلاحيات Firestore."); markReady(); };
    const unsubs = [
      onSnapshot(query(collection(db, "enquiries"), orderBy("createdAt", "desc"), limit(120)),
        (snapshot) => { setEnquiries(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Enquiry)); markReady(); }, fail),
      onSnapshot(collection(db, "projects"),
        (snapshot) => { setProjects(snapshot.docs.map((item) => ({ id: item.id, ...item.data() }) as Project)); markReady(); }, fail),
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
  const publishedMedia = media.filter((item) => item.status === "published").length;

  const stats = [
    { label: "إجمالي الاستفسارات", value: enquiries.length, note: "آخر 120 طلباً مستلماً", icon: "01", tone: "navy" },
    { label: "طلبات جديدة", value: newEnquiries, note: "تحتاج إلى مراجعة", icon: "02", tone: "gold" },
    { label: "طلبات قيد المتابعة", value: activeEnquiries, note: "قيد المعالجة أو التسعير", icon: "03", tone: "navy" },
    { label: "مشاريع منشورة", value: publishedProjects, note: publishedMedia + " صورة منشورة في المكتبة", icon: "04", tone: "gold" },
  ];

  return <div className="admin-page">
    <div className="admin-page-heading">
      <div><span className="admin-kicker">DMC GROUP / CONTROL ROOM</span><h1>نظرة عامة</h1><p>متابعة الطلبات والمحتوى المنشور من مكان واحد.</p></div>
      <span className="admin-date-stamp">{new Intl.DateTimeFormat("ar-DZ", { dateStyle: "full" }).format(new Date())}</span>
    </div>
    {loadError && <div className="admin-inline-alert" role="alert">{loadError}</div>}
    {!ready ? <div className="admin-loading-block"><span className="admin-loader"/>جارٍ تحميل مؤشرات اللوحة...</div> :
      <section className="admin-stats-grid" aria-label="مؤشرات اللوحة">
        {stats.map((stat) => <article className={"admin-stat-card admin-stat-card--" + stat.tone} key={stat.label}>
          <div className="admin-stat-top"><span>{stat.label}</span><i>{stat.icon}</i></div>
          <strong>{stat.value.toLocaleString("ar-DZ")}</strong><small>{stat.note}</small>
        </article>)}
      </section>}
    <div className="admin-overview-grid">
      <section className="admin-panel admin-overview-enquiries">
        <div className="admin-panel-heading"><div><span className="admin-kicker">LATEST INQUIRIES</span><h2>أحدث الطلبات</h2></div><Link to="/admin/enquiries" className="admin-inline-link">عرض الكل <span>↗</span></Link></div>
        {enquiries.length === 0 ? <div className="admin-empty-inline"><span className="admin-empty-mark">01</span><strong>لا توجد طلبات مستلمة بعد</strong><p>ستظهر هنا طلبات عروض الأسعار القادمة من الموقع.</p></div> :
          <div className="admin-recent-list">{enquiries.slice(0, 6).map((item) => <Link to={"/admin/enquiries?selected=" + item.id} className="admin-recent-row" key={item.id}>
            <span className="admin-recent-avatar">{item.name.trim().charAt(0) || "؟"}</span>
            <span className="admin-recent-copy"><strong>{item.name}</strong><small>{item.company || item.location || "طلب عبر الموقع"}</small></span>
            <span className={"admin-status-pill admin-status-pill--" + item.status}>{statusLabel(item.status)}</span>
            <time>{formatAdminDate(item.createdAt)}</time>
          </Link>)}</div>}
      </section>
      <section className="admin-panel admin-quick-actions">
        <div className="admin-panel-heading"><div><span className="admin-kicker">QUICK ACCESS</span><h2>إجراءات سريعة</h2></div></div>
        <Link to="/admin/enquiries" className="admin-action-link"><span className="admin-action-number">01</span><span><strong>مراجعة الاستفسارات</strong><small>{newEnquiries} طلب جديد بانتظار المراجعة</small></span><b>↗</b></Link>
        <Link to="/admin/projects" className="admin-action-link"><span className="admin-action-number">02</span><span><strong>إدارة المشاريع</strong><small>إضافة مشروع أو تعديل حالة النشر</small></span><b>↗</b></Link>
        <Link to="/admin/media" className="admin-action-link"><span className="admin-action-number">03</span><span><strong>رفع صور جديدة</strong><small>تنظيم الصور والنصوص البديلة</small></span><b>↗</b></Link>
      </section>
    </div>
    <section className="admin-panel admin-activity-panel">
      <div className="admin-panel-heading"><div><span className="admin-kicker">AUDIT TRAIL</span><h2>آخر التغييرات</h2></div><span className="admin-muted-label">سجل نشاط الإدارة</span></div>
      {activity.length === 0 ? <p className="admin-no-activity">سيظهر هنا سجل التغييرات عند إضافة أو تحديث الطلبات والمشاريع والوسائط.</p> :
        <div className="admin-activity-list">{activity.map((item) => <div className="admin-activity-row" key={item.id}>
          <i/><span><strong>{item.summary}</strong><small>{item.actor}</small></span><time>{formatAdminDate(item.createdAt, true)}</time>
        </div>)}</div>}
    </section>
  </div>;
}

function statusLabel(status: string) {
  return ({ new: "جديد", in_progress: "قيد المتابعة", quoted: "تم التسعير", won: "مكتمل", lost: "غير متابع", archived: "مؤرشف" } as Record<string, string>)[status] || status;
}
