import { useState, type FormEvent } from "react";
import { AdminButton } from "../components";

type LoginPageProps = {
  onLogin: (email: string, password: string) => Promise<void>;
  onResetPassword: (email: string) => Promise<void>;
};

export default function LoginPage({ onLogin, onResetPassword }: LoginPageProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try { await onLogin(email.trim().toLocaleLowerCase(), password); }
    catch { setMessage("تعذر تسجيل الدخول. تحقق من البريد وكلمة المرور وصلاحية الحساب."); }
    finally { setBusy(false); }
  }

  async function resetPassword() {
    if (!email.trim()) { setMessage("أدخل بريد الحساب أولاً لإرسال رابط إعادة التعيين."); return; }
    setBusy(true);
    setMessage("");
    try {
      await onResetPassword(email.trim().toLocaleLowerCase());
      setMessage("تم إرسال رابط إعادة تعيين كلمة المرور إذا كان الحساب مسجلاً.");
    } catch {
      setMessage("تعذر إرسال الرابط حالياً. تحقق من البريد أو إعدادات المصادقة.");
    } finally { setBusy(false); }
  }

  return <main className="admin-login-page" dir="rtl" lang="ar">
    <div className="admin-login-brand">
      <img className="admin-brand-symbol" src={import.meta.env.BASE_URL + "assets/dmc-logo-mark-white.svg"} alt="" width="43" height="43" />
      <span><strong>DMC GROUP</strong><small>لوحة الإدارة</small></span>
    </div>
    <section className="admin-login-panel">
      <h1>تسجيل الدخول</h1>
      <p>أدخل بيانات حساب الإدارة للوصول إلى لوحة التحكم.</p>
      <form onSubmit={submit} aria-label="تسجيل الدخول إلى لوحة الإدارة">
        <label>البريد الإلكتروني
          <input type="email" autoComplete="username" autoCapitalize="none" spellCheck={false} value={email} onChange={(event) => setEmail(event.target.value)} required maxLength={160} disabled={busy} aria-label="البريد الإلكتروني"/>
        </label>
        <label>كلمة المرور
          <span className="admin-password-field"><input type={showPassword ? "text" : "password"} autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required maxLength={128} disabled={busy} aria-label="كلمة المرور"/><button type="button" onClick={() => setShowPassword((value) => !value)} aria-pressed={showPassword} aria-label={showPassword ? "إخفاء كلمة المرور" : "إظهار كلمة المرور"}>{showPassword ? "إخفاء" : "إظهار"}</button></span>
        </label>
        {message && <p className="admin-form-message" role="alert" aria-live="assertive">{message}</p>}
        <AdminButton type="submit" loading={busy} loadingText="جارٍ التحقق..." icon="↗">دخول إلى لوحة التحكم</AdminButton>
      </form>
      <button className="admin-text-button" type="button" onClick={resetPassword} disabled={busy}>نسيت كلمة المرور؟</button>
      <div className="admin-login-footnote">كل حساب مسجّل يمكنه الدخول والوصول إلى لوحة الإدارة.</div>
    </section>
    <span className="admin-login-copyright">DMC GROUP · لوحة الإدارة</span>
  </main>;
}
