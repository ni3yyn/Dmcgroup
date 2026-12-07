import { useState, type ChangeEvent, type FormEvent } from "react";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { Eyebrow } from "../components/common/Eyebrow";
import { PageIntro } from "../components/common/PageIntro";
import { BrandedSelect } from "../components/common/BrandedSelect";

const MAX_FILE_SIZE = 8 * 1024 * 1024;
const MAX_FILES = 5;

export default function ContactPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.contact;
  const endpoint = import.meta.env.VITE_LEADS_ENDPOINT as string | undefined;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [fileError, setFileError] = useState("");
  const [detailLength, setDetailLength] = useState(0);

  function validateFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files || []);
    const message = lang === "ar"
      ? (files.length > MAX_FILES ? "يمكن إرفاق 5 صور كحد أقصى." : files.some((file) => file.size > MAX_FILE_SIZE) ? "يجب ألا يتجاوز حجم الصورة الواحدة 8 ميغابايت." : "")
      : (files.length > MAX_FILES ? "Vous pouvez joindre 5 images au maximum." : files.some((file) => file.size > MAX_FILE_SIZE) ? "Chaque image doit peser 8 Mo maximum." : "");
    setFileError(message);
    if (message) event.target.value = "";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint || status === "sending" || fileError) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    setStatus("sending");
    try {
      const response = await fetch(endpoint, { method: "POST", body: new FormData(form) });
      if (!response.ok) throw new Error("Request failed");
      setStatus("sent");
      form.reset();
      setDetailLength(0);
    } catch {
      setStatus("error");
    }
  }

  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section contact-section"><div className="container contact-grid">
      <div className="contact-aside"><Eyebrow>DMC GROUP</Eyebrow><h2>{t.common.contactTitle}</h2><p>{t.common.contactText}</p>
        <div className="contact-details">
          {contactInfo.phone && <a href={"tel:" + contactInfo.phone}><span>{lang === "ar" ? "الهاتف" : "Téléphone"}</span><strong>{contactInfo.phone}</strong></a>}
          {contactInfo.whatsapp && <a href={"https://wa.me/" + contactInfo.whatsapp.replace(/\D/g, "")} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><strong>{contactInfo.whatsapp}</strong></a>}
          {contactInfo.email && <a href={"mailto:" + contactInfo.email}><span>{lang === "ar" ? "البريد الإلكتروني" : "E-mail"}</span><strong>{contactInfo.email}</strong></a>}
          {contactInfo.address && <div><span>{lang === "ar" ? "العنوان" : "Adresse"}</span><strong>{contactInfo.address}</strong></div>}
        </div>
      </div>
      <form className="quote-form" onSubmit={handleSubmit} noValidate={false}>
        <div className="form-row">
          <label><span className="form-label-text">{t.form.name} <span aria-hidden="true">*</span></span><input name="name" autoComplete="name" autoCapitalize="words" maxLength={100} placeholder={t.form.namePlaceholder} required /></label>
          <label><span className="form-label-text">{t.form.company}</span><input name="company" autoComplete="organization" maxLength={120} placeholder={t.form.companyPlaceholder} /></label>
        </div>
        <div className="form-row">
          <label><span className="form-label-text">{t.form.phone} <span aria-hidden="true">*</span></span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} pattern="[+0-9() .-]{7,24}" title={lang === "ar" ? "أدخل رقم هاتف صحيحاً" : "Saisissez un numéro de téléphone valide"} placeholder={t.form.phonePlaceholder} required /></label>
          <label><span className="form-label-text">{t.form.email} <span aria-hidden="true">*</span></span><input name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} placeholder={t.form.emailPlaceholder} required /></label>
        </div>
        <div className="form-row">
          <label><span className="form-label-text">{t.form.service} <span aria-hidden="true">*</span></span><BrandedSelect name="service" required placeholder={t.form.chooseService} options={t.services.map((service) => ({ value: service.id, label: service.title }))} /></label>
          <label><span className="form-label-text">{t.form.location} <span aria-hidden="true">*</span></span><input name="location" autoComplete="street-address" maxLength={180} placeholder={t.form.locationPlaceholder} required /></label>
        </div>
        <label><span className="form-label-text">{t.form.details} <span aria-hidden="true">*</span></span><textarea name="details" rows={5} minLength={10} maxLength={2000} onChange={(event) => setDetailLength(event.target.value.length)} placeholder={t.form.detailsPlaceholder} required /></label>
        <span className="form-counter" aria-live="polite">{detailLength}/2000</span>
        <label className="file-field"><span className="form-label-text">{t.form.attachments}</span><input name="attachments" type="file" accept="image/jpeg,image/png,image/webp,image/heic" multiple onChange={validateFiles} aria-describedby="attachment-hint attachment-error" /></label>
        <span id="attachment-hint" className="file-hint">{lang === "ar" ? "حتى 5 صور، بحد أقصى 8 ميغابايت للصورة." : "Jusqu'à 5 images, 8 Mo maximum par image."}</span>
        {fileError && <p id="attachment-error" className="form-validation" role="alert">{fileError}</p>}
        {!endpoint && <p className="form-note">{t.common.formPending}</p>}
        {status === "sent" && <p className="form-status success" role="status" aria-live="polite">{t.common.sent}</p>}
        {status === "error" && <p className="form-status error" role="alert">{t.common.failed}</p>}
        <button className="button button-navy form-submit" type="submit" disabled={!endpoint || status === "sending" || !!fileError} aria-busy={status === "sending"}>
          {status === "sending" ? t.common.sending : t.common.send}<span aria-hidden="true">↗</span>
        </button>
      </form>
    </div></section>
  </>;
}
