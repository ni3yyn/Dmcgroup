import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { auth, db, isFirebaseConfigured } from "../lib/firebase";
import AdminShell from "./components/AdminShell";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/OverviewPage";
import EnquiriesPage from "./pages/EnquiriesPage";
import ProjectsPage from "./pages/ProjectsPage";
import MediaPage from "./pages/MediaPage";
import EmailPage from "./pages/EmailPage";
import "./admin.css";

type SessionState = "loading" | "signed-out" | "admin" | "unconfigured" | "error";

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<SessionState>("loading");

  useEffect(() => {
    document.title = "DMC Group | Admin";
    let robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (!robots) {
      robots = document.createElement("meta");
      robots.name = "robots";
      document.head.appendChild(robots);
    }
    const previous = robots.content;
    robots.content = "noindex,nofollow,noarchive";
    return () => { robots!.content = previous; };
  }, []);

  useEffect(() => {
    const firebaseAuth = auth;
    const firestore = db;
    if (!firebaseAuth || !firestore) { setSession("unconfigured"); return; }
    return onAuthStateChanged(firebaseAuth, (nextUser) => {
      setUser(nextUser);
      setSession(nextUser ? "admin" : "signed-out");
    }, () => setSession("error"));
  }, []);

  async function login(email: string, password: string) {
    if (!auth) throw new Error("Firebase Authentication is not configured.");
    await signInWithEmailAndPassword(auth, email, password);
  }

  async function resetPassword(email: string) {
    if (!auth) throw new Error("Firebase Authentication is not configured.");
    await sendPasswordResetEmail(auth, email);
  }

  async function logout() {
    if (auth) await signOut(auth);
  }

  if (!isFirebaseConfigured || session === "unconfigured") {
    return <main className="admin-system-state" dir="rtl"><h1>إعداد لوحة الإدارة غير مكتمل</h1><p>أضف إعدادات تطبيق Firebase للويب، ثم فعّل Email/Password Authentication وأنشئ قاعدة Cloud Firestore في مشروع DMC. تحتاج لوحة الإدارة إلى هاتين الخدمتين فقط.</p></main>;
  }
  if (session === "loading") {
    return <main className="admin-system-state" dir="rtl"><span className="admin-loader"/><p>جارٍ التحقق من تسجيل الدخول...</p></main>;
  }
  if (session === "error") {
    return <main className="admin-system-state" dir="rtl"><h1>تعذر التحقق من الحساب</h1><p>تحقق من اتصال Firestore وقواعد الأمان، ثم أعد تحميل الصفحة.</p></main>;
  }
  if (session === "signed-out" || !user) return <LoginPage onLogin={login} onResetPassword={resetPassword}/>;

  return <Routes>
    <Route element={<AdminShell email={user.email || "Administrator"} onSignOut={logout}/>}>
      <Route index element={<OverviewPage/>}/>
      <Route path="enquiries" element={<EnquiriesPage/>}/>
      <Route path="projects" element={<ProjectsPage/>}/>
      <Route path="media" element={<MediaPage/>}/>
      <Route path="email" element={<EmailPage/>}/>
      <Route path="*" element={<Navigate to="/admin" replace/>}/>
    </Route>
  </Routes>;
}
