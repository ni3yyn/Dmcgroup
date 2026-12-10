import { useEffect, useRef, useState, type PointerEvent } from "react";
import { NavLink, Outlet, useLocation } from "react-router-dom";

type AdminShellProps = { email: string; onSignOut: () => void };
const navigation = [
  { to: "/admin", label: "نظرة عامة", icon: "grid", end: true },
  { to: "/admin/enquiries", label: "الطلبات والاستفسارات", icon: "inbox", end: false },
  { to: "/admin/projects", label: "المحتوى والنشر", icon: "building", end: false },
  { to: "/admin/media", label: "مكتبة الوسائط", icon: "image", end: false },
  { to: "/admin/email", label: "البريد الإلكتروني", icon: "mail", end: false },
];
const titles: Record<string, string> = {
  "/admin": "نظرة عامة", "/admin/enquiries": "الطلبات والاستفسارات",
  "/admin/projects": "إدارة المحتوى والنشر", "/admin/media": "مكتبة الوسائط", "/admin/email": "البريد الإلكتروني",
};
function NavIcon({ name }: { name: string }) {
  const paths: Record<string, string> = {
    grid: "M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z",
    inbox: "M4 5h16v14H4z M4 13h4l2 3h4l2-3h4",
    building: "M4 20V5l8-2 8 2v15 M8 8h2 M14 8h2 M8 12h2 M14 12h2 M10 20v-4h4v4",
    image: "M4 4h16v16H4z M7 15l3-3 3 3 2-2 5 5 M9 9h.01",
    mail: "M3 6h18v12H3z M3 7l9 7 9-7",
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={paths[name] || paths.grid}/></svg>;
}
export default function AdminShell({ email, onSignOut }: AdminShellProps) {
  const location = useLocation();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const touchStart = useRef<{x:number;y:number;fromDrawer:boolean;pointerId:number}|null>(null);
  useEffect(() => {
    if (!drawerOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") setDrawerOpen(false); };
    document.addEventListener("keydown", onKeyDown);
    return () => { document.body.style.overflow = previous; document.removeEventListener("keydown", onKeyDown); };
  }, [drawerOpen]);
  useEffect(() => { setDrawerOpen(false); }, [location.pathname]);
  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType !== "touch" || window.innerWidth > 680) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    touchStart.current = { x:event.clientX, y:event.clientY, fromDrawer:Boolean((event.target as HTMLElement).closest(".admin-sidebar")), pointerId:event.pointerId };
  }
  function handlePointerUp(event: PointerEvent<HTMLDivElement>) {
    const start=touchStart.current;
    if (!start || event.pointerId!==start.pointerId) return;
    touchStart.current=null;
    if (window.innerWidth>680) return;
    const dx=event.clientX-start.x, dy=event.clientY-start.y;
    if (Math.abs(dx)<48 || Math.abs(dx)<Math.abs(dy)*1.2) return;
    if (drawerOpen && start.fromDrawer && dx>0) setDrawerOpen(false);
    else if (!drawerOpen && start.x>window.innerWidth-80 && dx< -48) setDrawerOpen(true);
  }
  const title = titles[location.pathname.replace(/\/$/, "")] || "لوحة الإدارة";
  const initial = (email.trim().charAt(0) || "D").toLocaleUpperCase();
  return <div className="admin-app" dir="rtl" lang="ar" onPointerDown={handlePointerDown} onPointerUp={handlePointerUp} onPointerCancel={() => { touchStart.current=null; }}>
    <a className="admin-skip-link" href="#admin-main">تخطي إلى المحتوى الرئيسي</a>
    {drawerOpen && <button type="button" className="admin-drawer-backdrop" aria-label="إغلاق القائمة" onClick={() => setDrawerOpen(false)}/>}
    <aside id="admin-mobile-drawer" className={"admin-sidebar" + (drawerOpen ? " is-open" : "")} aria-label="لوحة الإدارة" aria-hidden={window.innerWidth <= 680 ? !drawerOpen : undefined}>
      <NavLink to="/admin" className="admin-side-brand" aria-label="DMC Group — الصفحة الرئيسية للوحة الإدارة">
        <img className="admin-brand-symbol" src={import.meta.env.BASE_URL + "assets/dmc-logo-mark-white.svg"} alt="" width="43" height="43" />
        <span><strong>DMC GROUP</strong><small>لوحة الإدارة</small></span>
      </NavLink>
      <button type="button" className="admin-drawer-close" onClick={() => setDrawerOpen(false)} aria-label="إغلاق القائمة">×</button>
      <div className="admin-side-label">إدارة الموقع</div>
      <nav className="admin-side-nav" aria-label="القائمة الرئيسية">
        {navigation.map((item) => <NavLink key={item.to} to={item.to} end={item.end} className={({ isActive }) => isActive ? "is-active" : ""}>
          <NavIcon name={item.icon}/><span>{item.label}</span>
        </NavLink>)}
      </nav>
      <div className="admin-side-bottom"><span className="admin-live-dot" aria-hidden="true"/><span>مساحة إدارة خاصة</span></div>
    </aside>
    <div className="admin-main-column">
      <header className="admin-topbar" aria-label="الشريط العلوي">
        <div className="admin-topbar-start"><button type="button" className="admin-menu-trigger" aria-label="فتح قائمة الإدارة" aria-controls="admin-mobile-drawer" aria-expanded={drawerOpen} onClick={() => setDrawerOpen(true)}><span/><span/><span/></button><div className="admin-breadcrumb"><strong>{title}</strong></div></div>
        <div className="admin-account">
          <span className="admin-avatar" aria-hidden="true" title={email}>{initial}</span>
          <span className="admin-account-email" dir="ltr" title={email}>{email}</span>
          <button type="button" onClick={onSignOut} aria-label="تسجيل الخروج من لوحة الإدارة">تسجيل الخروج</button>
        </div>
      </header>
      <main id="admin-main" className="admin-content" tabIndex={-1}><Outlet/></main>
      <footer className="admin-footer"><span>DMC GROUP</span><span>لوحة إدارة الموقع · {new Date().getFullYear()}</span></footer>
    </div>
  </div>;
}
