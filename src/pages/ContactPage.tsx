import { useState, type FormEvent } from "react";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { Eyebrow } from "../components/common/Eyebrow";
import { PageIntro } from "../components/common/PageIntro";
import { BrandedSelect } from "../components/common/BrandedSelect";
import { submitEnquiry } from "../lib/enquiries";
import { isFirebaseConfigured } from "../lib/firebase";

export default function ContactPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.contact;
  const enquiryServiceEnabled = isFirebaseConfigured;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [detailLength, setDetailLength] = useState(0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    // Quiet honeypot: bots see a successful response without creating a lead.
    if (String(values.get("website") || "").trim()) {
      setStatus("sent");
      form.reset();
      setDetailLength(0);
      return;
    }

    setStatus("sending");
    try {
      await submitEnquiry({
        name: String(values.get("name") || ""),
        company: String(values.get("company") || ""),
        phone: String(values.get("phone") || ""),
        email: String(values.get("email") || ""),
        service: String(values.get("service") || ""),
        location: String(values.get("location") || ""),
        details: String(values.get("details") || ""),
        locale: lang,
        website: String(values.get("website") || ""),
      });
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
      <form className={"quote-form" + (status === "sent" ? " is-sent" : "")} onSubmit={handleSubmit}>
        <div className="quote-form-fields" aria-hidden={status === "sent"}>
          <div className="form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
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
          {!enquiryServiceEnabled && <p className="form-note">{t.common.formPending}</p>}
          {status === "error" && <p className="form-status error" role="alert">{t.common.failed}</p>}
          <button className="button button-navy form-submit" type="submit" disabled={!enquiryServiceEnabled || status === "sending"} aria-busy={status === "sending"}>
            {status === "sending" ? t.common.sending : t.common.send}<span aria-hidden="true">↗</span>
          </button>
        </div>
        {status === "sent" && (
          <div className="form-success-panel" role="status" aria-live="polite">
            <span className="form-success-kicker">{t.common.receivedLabel}</span>
            <span className="form-success-mark" aria-hidden="true">
              <svg viewBox="0 0 48 48" focusable="false">
                <circle cx="24" cy="24" r="21" />
                <path d="m14.5 24.5 6.2 6.2 13-14" />
              </svg>
            </span>
            <h2>{t.common.sentTitle}</h2>
            <p>{t.common.sent}</p>
            <button className="form-success-restart" type="button" onClick={() => setStatus("idle")}>
              {t.common.sendAnother}<span aria-hidden="true">↗</span>
            </button>
          </div>
        )}
      </form>
    </div></section>
  </>;
}
