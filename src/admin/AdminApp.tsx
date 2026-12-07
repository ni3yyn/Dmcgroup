import { useEffect, useState } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { onAuthStateChanged, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, type User } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, isFirebaseConfigured, isAppCheckConfigured } from "../lib/firebase";
import AdminShell from "./components/AdminShell";
import LoginPage from "./pages/LoginPage";
import OverviewPage from "./pages/OverviewPage";
import EnquiriesPage from "./pages/EnquiriesPage";
import ProjectsPage from "./pages/ProjectsPage";
import MediaPage from "./pages/MediaPage";
import "./admin.css";

type SessionState = "loading" | "signed-out" | "admin" | "denied" | "unconfigured" | "error";

export default function AdminApp() {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<SessionState>("loading");
  const [checkingAdmin, setCheckingAdmin] = useState(false);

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
    return onAuthStateChanged(firebaseAuth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) { setSession("signed-out"); return; }
      setCheckingAdmin(true);
      try {
        const profile = await getDoc(doc(firestore, "adminUsers", nextUser.uid));
        setSession(profile.exists() && profile.data().active === true ? "admin" : "denied");
      } catch {
        setSession("error");
      } finally {
        setCheckingAdmin(false);
      }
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

  if (!isFirebaseConfigured || !isAppCheckConfigured || session === "unconfigured") {
    return <main className="admin-system-state" dir="rtl"><h1>إعداد لوحة الإدارة غير مكتمل</h1><p>أضف إعدادات تطبيق Firebase للويب ومفتاح Firebase App Check (reCAPTCHA v3)، ثم فعّل Email/Password Authentication وCloud Firestore في مشروع DMC. لا يحتاج هذا النظام إلى Firebase Storage.</p></main>;
  }
  if (session === "loading" || checkingAdmin) {
    return <main className="admin-system-state" dir="rtl"><span className="admin-loader"/><p>جارٍ التحقق من صلاحية الوصول...</p></main>;
  }
  if (session === "error") {
    return <main className="admin-system-state" dir="rtl"><h1>تعذر التحقق من الحساب</h1><p>تحقق من اتصال Firestore وقواعد الأمان، ثم أعد تحميل الصفحة.</p></main>;
  }
  if (session === "denied") {
    return <main className="admin-system-state" dir="rtl"><h1>هذا الحساب غير معتمد للإدارة</h1><p>تسجيل الدخول وحده لا يمنح صلاحية الوصول. يجب اعتماد الحساب من مسؤول النظام.</p><button className="admin-primary-button" onClick={logout}>تسجيل الخروج</button></main>;
  }
  if (session === "signed-out" || !user) return <LoginPage onLogin={login} onResetPassword={resetPassword}/>;

  return <Routes>
    <Route element={<AdminShell email={user.email || "Administrator"} onSignOut={logout}/>}>
      <Route index element={<OverviewPage/>}/>
      <Route path="enquiries" element={<EnquiriesPage/>}/>
      <Route path="projects" element={<ProjectsPage/>}/>
      <Route path="media" element={<MediaPage/>}/>
      <Route path="*" element={<Navigate to="/admin" replace/>}/>
    </Route>
  </Routes>;
}
