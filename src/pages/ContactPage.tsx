import { useState, type FormEvent } from "react";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { Eyebrow } from "../components/common/Eyebrow";
import { PageIntro } from "../components/common/PageIntro";

export default function ContactPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.contact;
  const endpoint = import.meta.env.VITE_LEADS_ENDPOINT as string | undefined;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint) return;
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(endpoint, { method: "POST", body: new FormData(form) });
      if (!response.ok) throw new Error("Request failed");
      setStatus("sent");
      form.reset();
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
          {contactInfo.whatsapp && <a href={"https://wa.me/" + contactInfo.whatsapp.replace(/\D/g, "")} target="_blank" rel="noreferrer"><span>WhatsApp</span><strong>{contactInfo.whatsapp}</strong></a>}
          {contactInfo.email && <a href={"mailto:" + contactInfo.email}><span>{lang === "ar" ? "البريد الإلكتروني" : "E-mail"}</span><strong>{contactInfo.email}</strong></a>}
          {contactInfo.address && <div><span>{lang === "ar" ? "العنوان" : "Adresse"}</span><strong>{contactInfo.address}</strong></div>}
        </div>
      </div>
      <form className="quote-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>{t.form.name}<input name="name" placeholder={t.form.namePlaceholder} required /></label>
          <label>{t.form.company}<input name="company" placeholder={t.form.companyPlaceholder} /></label>
        </div>
        <div className="form-row">
          <label>{t.form.phone}<input name="phone" type="tel" placeholder={t.form.phonePlaceholder} required /></label>
          <label>{t.form.email}<input name="email" type="email" placeholder={t.form.emailPlaceholder} required /></label>
        </div>
        <div className="form-row">
          <label>{t.form.service}<select name="service" required defaultValue="">
            <option value="" disabled>{t.form.chooseService}</option>
            {t.services.map((service) => <option value={service.id} key={service.id}>{service.title}</option>)}
          </select></label>
          <label>{t.form.location}<input name="location" placeholder={t.form.locationPlaceholder} required /></label>
        </div>
        <label>{t.form.details}<textarea name="details" rows={5} placeholder={t.form.detailsPlaceholder} required /></label>
        <label className="file-field">{t.form.attachments}<input name="attachments" type="file" accept="image/*" multiple /></label>
        {!endpoint && <p className="form-note">{t.common.formPending}</p>}
        {status === "sent" && <p className="form-status success">{t.common.sent}</p>}
        {status === "error" && <p className="form-status error">{t.common.failed}</p>}
        <button className="button button-navy form-submit" type="submit" disabled={!endpoint || status === "sending"}>
          {status === "sending" ? t.common.sending : t.common.send}<span>↗</span>
        </button>
      </form>
    </div></section>
  </>;
}
