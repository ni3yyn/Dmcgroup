import { useState, type FormEvent } from "react";

type LoginPageProps = {
  onLogin: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
};

export default function LoginPage({ onLogin, onResetPassword }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try { await onLogin(email.trim(), password); }
    catch { setMessage("تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور وصلاحية الحساب."); }
    finally { setBusy(false); }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessage("أدخل بريد الحساب أولاً لإرسال رابط إعادة التعيين."); return; }
    setBusy(true);
    setMessage("");
    try {
      await onResetPassword(email.trim());
      setMessage("تم إرسال رابط إعادة تعيين كلمة المرور إذا كان الحساب مسجلاً.");
    } catch {
      setMessage("تعذر إرسال الرابط حالياً. تحقق من البريد أو إعدادات المصادقة.");
    } finally { setBusy(false); }
  }

  return <main className="admin-login-page" dir="rtl" lang="ar">
    <div className="admin-login-brand">
      <span className="admin-brand-house" aria-hidden="true">⌂</span>
      <span><strong>DMC</strong><small>GROUP · ADMINISTRATION</small></span>
    </div>
    <section className="admin-login-panel">
      <span className="admin-kicker">مساحة الإدارة الخاصة</span>
      <h1>تسجيل الدخول</h1>
      <p>أدخل بيانات حساب الإدارة للوصول إلى لوحة التحكم.</p>
      <form onSubmit={submit}>
        <label>البريد الإلكتروني
          <input type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={160} />
        </label>
        <label>كلمة المرور
          <input type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={128} />
        </label>
        {message && <p className="admin-form-message" role="alert">{message}</p>}
        <button className="admin-primary-button" type="submit" disabled={busy}>{busy ? "جارٍ التحقق..." : "دخول إلى لوحة التحكم"}<span>↗</span></button>
      </form>
      <button className="admin-text-button" type="button" onClick={resetPassword} disabled={busy}>نسيت كلمة المرور؟</button>
      <div className="admin-login-footnote">الوصول مخصص للحسابات التي اعتمدها مسؤول النظام فقط.</div>
    </section>
    <span className="admin-login-copyright">DMC GROUP · PRIVATE MANAGEMENT</span>
  </main>;
}
