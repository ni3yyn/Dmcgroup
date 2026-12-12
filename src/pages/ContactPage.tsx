import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { PageIntro } from "../components/common/PageIntro";
import { BrandedSelect } from "../components/common/BrandedSelect";
import { submitEnquiry } from "../lib/enquiries";
import {
  compressEnquiryImage,
  isEnquiryUploadConfigured,
  MAX_ENQUIRY_IMAGE_SIZE,
  uploadEnquiryImage,
} from "../lib/cloudinary";
import { isFirebaseConfigured } from "../lib/firebase";
import "./contact-page.css";

const MAX_ATTACHMENTS = 3;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"].join(",");

type ContactAttachment = {
  id: string;
  file: File;
  previewUrl: string;
  uploadState: "preparing" | "uploading" | "uploaded" | "error";
  progress: number;
  prepared: boolean;
  uploadedUrl?: string;
  error?: string;
};

export default function ContactPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.contact;
  const enquiryServiceEnabled = isFirebaseConfigured;
  const imageUploadEnabled = isEnquiryUploadConfigured;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [detailLength, setDetailLength] = useState(0);
  const [attachments, setAttachments] = useState<ContactAttachment[]>([]);
  const [attachmentError, setAttachmentError] = useState("");
  const [formError, setFormError] = useState("");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});
  const attachmentRef = useRef(attachments);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const successPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => {
    attachmentRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  }, []);

  useEffect(() => {
    if (status !== "sent") return;
    const frame = window.requestAnimationFrame(() => {
      successPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [status]);

  useEffect(() => {
    if (status !== "sending") return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previousOverflow; };
  }, [status]);

  function updateAttachments(updater: (current: ContactAttachment[]) => ContactAttachment[]) {
    const next = updater(attachmentRef.current);
    attachmentRef.current = next;
    setAttachments(next);
  }

  function clearAttachments() {
    attachmentRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    attachmentRef.current = [];
    setAttachments([]);
    setAttachmentError("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  function uploadFailureMessage() {
    return lang === "ar"
      ? "تعذر رفع الصورة. تحقق من الاتصال ثم أعد المحاولة."
      : "Impossible de téléverser l’image. Vérifiez la connexion puis réessayez.";
  }

  async function processAttachment(id: string, sourceFile: File, alreadyPrepared: boolean) {
    try {
      let file = sourceFile;
      if (!alreadyPrepared) {
        file = await compressEnquiryImage(sourceFile);
        const existing = attachmentRef.current.find((item) => item.id === id);
        if (!existing) return;
        const previewUrl = URL.createObjectURL(file);
        URL.revokeObjectURL(existing.previewUrl);
        updateAttachments((current) => current.map((item) => item.id === id
          ? { ...item, file, previewUrl, prepared: true, uploadState: "uploading", progress: 0, error: undefined }
          : item));
      } else {
        updateAttachments((current) => current.map((item) => item.id === id
          ? { ...item, uploadState: "uploading", progress: 0, error: undefined }
          : item));
      }

      const uploaded = await uploadEnquiryImage(file, (progress) => {
        updateAttachments((current) => current.map((item) => item.id === id
          ? { ...item, progress }
          : item));
      });
      updateAttachments((current) => current.map((item) => item.id === id
        ? { ...item, uploadedUrl: uploaded.secureUrl, uploadState: "uploaded", progress: 100, error: undefined }
        : item));
    } catch (error) {
      const code = error instanceof Error ? error.message : "";
      const message = code === "IMAGE_FILE_TOO_LARGE" ? t.form.attachmentsSizeError
        : code === "IMAGE_TYPE_NOT_SUPPORTED" ? t.form.attachmentsTypeError
        : code === "IMAGE_DECODE_FAILED" || code === "IMAGE_COMPRESSION_FAILED" ? t.form.attachmentsProcessingError
        : uploadFailureMessage();
      updateAttachments((current) => current.map((item) => item.id === id
        ? { ...item, uploadState: "error", error: message }
        : item));
    }
  }

  async function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selectedFiles.length || status === "sending") return;

    const remaining = MAX_ATTACHMENTS - attachmentRef.current.length;
    if (remaining <= 0) {
      setAttachmentError(t.form.attachmentsLimit);
      return;
    }

    const accepted: ContactAttachment[] = [];
    const errors: string[] = [];
    for (const file of selectedFiles.slice(0, remaining)) {
      if (!IMAGE_TYPES.split(",").includes(file.type)) {
        errors.push(t.form.attachmentsTypeError);
        continue;
      }
      if (file.size > MAX_ENQUIRY_IMAGE_SIZE) {
        errors.push(t.form.attachmentsSizeError);
        continue;
      }
      accepted.push({
        id: crypto.randomUUID(),
        file,
        previewUrl: URL.createObjectURL(file),
        uploadState: "preparing",
        progress: 0,
        prepared: false,
      });
    }
    if (selectedFiles.length > remaining) errors.push(t.form.attachmentsLimit);
    if (errors.length) setAttachmentError(errors[0]);
    else setAttachmentError("");

    if (!accepted.length) return;
    updateAttachments((current) => [...current, ...accepted].slice(0, MAX_ATTACHMENTS));
    accepted.forEach((item) => { void processAttachment(item.id, item.file, false); });
  }

  function removeAttachment(id: string) {
    const item = attachmentRef.current.find((attachment) => attachment.id === id);
    if (!item || item.uploadState === "preparing" || item.uploadState === "uploading") return;
    URL.revokeObjectURL(item.previewUrl);
    updateAttachments((current) => current.filter((attachment) => attachment.id !== id));
    setAttachmentError("");
  }

  function retryAttachment(id: string) {
    const item = attachmentRef.current.find((attachment) => attachment.id === id);
    if (!item || item.uploadState !== "error") return;
    void processAttachment(item.id, item.file, item.prepared);
  }

  function clearFieldError(name: string) {
    setValidationErrors((current) => {
      if (!current[name]) return current;
      const next = { ...current };
      delete next[name];
      return next;
    });
  }

  function focusInvalidField(form: HTMLFormElement, name: string) {
    const isService = name === "service";
    const target = isService
      ? form.querySelector<HTMLButtonElement>(".branded-select-trigger")
      : form.elements.namedItem(name) as HTMLElement | null;
    const scrollTarget = isService
      ? form.querySelector<HTMLElement>(".branded-select")
      : target;
    if (!target || !scrollTarget) return;
    scrollTarget.scrollIntoView({ behavior: "smooth", block: "center" });
    target.focus({ preventScroll: true });
  }

  function validateForm(form: HTMLFormElement, values: FormData) {
    const messages = lang === "ar" ? {
      name: "يرجى إدخال الاسم بشكل صحيح.",
      phone: "يرجى إدخال رقم هاتف صحيح.",
      email: "يرجى إدخال بريد إلكتروني صحيح.",
      service: "يرجى اختيار الخدمة المطلوبة.",
      location: "يرجى إدخال موقع المشروع.",
      details: "يرجى كتابة تفاصيل الطلب (10 أحرف على الأقل).",
    } : {
      name: "Veuillez saisir un nom valide.",
      phone: "Veuillez saisir un numéro de téléphone valide.",
      email: "Veuillez saisir une adresse e-mail valide.",
      service: "Veuillez choisir le service souhaité.",
      location: "Veuillez indiquer l’emplacement du projet.",
      details: "Veuillez décrire votre demande (10 caractères minimum).",
    };
    const name = String(values.get("name") || "").trim();
    const phone = String(values.get("phone") || "").trim();
    const email = String(values.get("email") || "").trim();
    const service = String(values.get("service") || "").trim();
    const location = String(values.get("location") || "").trim();
    const details = String(values.get("details") || "").trim();
    const errors: Record<string, string> = {};
    if (name.length < 2) errors.name = messages.name;
    if (!/^[+0-9() .-]{7,24}$/.test(phone) || phone.replace(/\D/g, "").length < 7) errors.phone = messages.phone;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) errors.email = messages.email;
    if (!service) errors.service = messages.service;
    if (location.length < 2 || location.length > 180) errors.location = messages.location;
    if (details.length < 10 || details.length > 2000) errors.details = messages.details;
    setValidationErrors(errors);
    const firstInvalid = ["name", "phone", "email", "service", "location", "details"].find((field) => errors[field]);
    if (firstInvalid) {
      window.requestAnimationFrame(() => focusInvalidField(form, firstInvalid));
      return false;
    }
    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending") return;
    const form = event.currentTarget;
    const values = new FormData(form);

    // Quiet honeypot: bots see a successful response without creating a lead.
    if (String(values.get("website") || "").trim()) {
      clearAttachments();
      setStatus("sent");
      form.reset();
      setDetailLength(0);
      setValidationErrors({});
      return;
    }

    if (!validateForm(form, values)) return;

    const pendingAttachments = attachmentRef.current.filter((item) => item.uploadState === "preparing" || item.uploadState === "uploading");
    if (pendingAttachments.length) {
      setAttachmentError(lang === "ar" ? "انتظر اكتمال رفع الصور قبل إرسال الطلب." : "Veuillez attendre la fin du téléversement des images.");
      document.querySelector(".contact-attachments")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const failedAttachments = attachmentRef.current.filter((item) => item.uploadState !== "uploaded" || !item.uploadedUrl);
    if (failedAttachments.length) {
      setAttachmentError(lang === "ar" ? "أعد رفع الصور التي تعذر تحميلها قبل إرسال الطلب." : "Veuillez réessayer les images qui n’ont pas pu être téléversées.");
      document.querySelector(".contact-attachments")?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    if (attachmentRef.current.length && !imageUploadEnabled) {
      setAttachmentError(t.form.attachmentsUnavailable);
      return;
    }

    setStatus("sending");
    setFormError("");
    setAttachmentError("");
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
        attachments: attachmentRef.current.map((item) => item.uploadedUrl!).filter(Boolean),
      });
      clearAttachments();
      setStatus("sent");
      form.reset();
      setDetailLength(0);
      setValidationErrors({});
    } catch {
      setFormError(t.common.failed);
      setStatus("error");
    }
  }

  function imageSizeLabel(bytes: number) {
    return bytes < 1024 * 1024
      ? Math.max(1, Math.round(bytes / 1024)) + " KB"
      : (bytes / (1024 * 1024)).toFixed(1) + " MB";
  }

  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section contact-section">
      <div className="container contact-grid">
        <aside className="contact-aside">
          <span className="contact-aside-rule" aria-hidden="true"/>
          <h2>{t.common.contactTitle}</h2>
          <p>{t.common.contactText}</p>
          <div className="contact-details">
            {contactInfo.phone && <a href={"tel:" + contactInfo.phone}><span>{lang === "ar" ? "الهاتف" : "Téléphone"}</span><strong>{contactInfo.phone}</strong></a>}
            {contactInfo.whatsapp && <a href={"https://wa.me/" + contactInfo.whatsapp.replace(/\D/g, "")} target="_blank" rel="noopener noreferrer"><span>WhatsApp</span><strong>{contactInfo.whatsapp}</strong></a>}
            {contactInfo.email && <a href={"mailto:" + contactInfo.email}><span>{lang === "ar" ? "البريد الإلكتروني" : "E-mail"}</span><strong>{contactInfo.email}</strong></a>}
            {contactInfo.address && <div><span>{lang === "ar" ? "العنوان" : "Adresse"}</span><strong>{contactInfo.address}</strong></div>}
          </div>
        </aside>

        <form className={"quote-form" + (status === "sent" ? " is-sent" : "")} onSubmit={handleSubmit} noValidate>
          <div className="quote-form-fields" aria-hidden={status === "sent"}>
            <div className="form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
            <div className="contact-form-heading">
              <h2>{lang === "ar" ? "بيانات الطلب" : "Votre demande"}</h2>
              <p>{lang === "ar" ? "أكمل البيانات الأساسية، ويمكنك إرفاق صور توضح حالة الموقع." : "Renseignez les informations essentielles et ajoutez des photos du site si nécessaire."}</p>
            </div>
            <div className="form-row">
              <label className={"quote-field" + (validationErrors.name ? " has-error" : "")}><span className="form-label-text">{t.form.name} <span aria-hidden="true">*</span></span><input name="name" autoComplete="name" autoCapitalize="words" maxLength={100} placeholder={t.form.namePlaceholder} required aria-invalid={Boolean(validationErrors.name)} aria-describedby={validationErrors.name ? "contact-error-name" : undefined} onChange={() => clearFieldError("name")} />{validationErrors.name && <small className="contact-field-error" id="contact-error-name" role="alert">{validationErrors.name}</small>}</label>
              <label><span className="form-label-text">{t.form.company}</span><input name="company" autoComplete="organization" maxLength={120} placeholder={t.form.companyPlaceholder} /></label>
            </div>
            <div className="form-row">
              <label className={"quote-field" + (validationErrors.phone ? " has-error" : "")}><span className="form-label-text">{t.form.phone} <span aria-hidden="true">*</span></span><input name="phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={24} placeholder={t.form.phonePlaceholder} required aria-invalid={Boolean(validationErrors.phone)} aria-describedby={validationErrors.phone ? "contact-error-phone" : undefined} onChange={() => clearFieldError("phone")} />{validationErrors.phone && <small className="contact-field-error" id="contact-error-phone" role="alert">{validationErrors.phone}</small>}</label>
              <label className={"quote-field" + (validationErrors.email ? " has-error" : "")}><span className="form-label-text">{t.form.email} <span aria-hidden="true">*</span></span><input name="email" type="email" inputMode="email" autoComplete="email" maxLength={160} placeholder={t.form.emailPlaceholder} required aria-invalid={Boolean(validationErrors.email)} aria-describedby={validationErrors.email ? "contact-error-email" : undefined} onChange={() => clearFieldError("email")} />{validationErrors.email && <small className="contact-field-error" id="contact-error-email" role="alert">{validationErrors.email}</small>}</label>
            </div>
            <div className="form-row">
              <label className={"quote-field" + (validationErrors.service ? " has-error" : "")}><span className="form-label-text">{t.form.service} <span aria-hidden="true">*</span></span><BrandedSelect name="service" required invalid={Boolean(validationErrors.service)} describedBy={validationErrors.service ? "contact-error-service" : undefined} placeholder={t.form.chooseService} options={t.services.map((service) => ({ value: service.id, label: service.title }))} onChange={() => clearFieldError("service")} />{validationErrors.service && <small className="contact-field-error" id="contact-error-service" role="alert">{validationErrors.service}</small>}</label>
              <label className={"quote-field" + (validationErrors.location ? " has-error" : "")}><span className="form-label-text">{t.form.location} <span aria-hidden="true">*</span></span><input name="location" autoComplete="street-address" maxLength={180} placeholder={t.form.locationPlaceholder} required aria-invalid={Boolean(validationErrors.location)} aria-describedby={validationErrors.location ? "contact-error-location" : undefined} onChange={() => clearFieldError("location")} />{validationErrors.location && <small className="contact-field-error" id="contact-error-location" role="alert">{validationErrors.location}</small>}</label>
            </div>
            <label className={"contact-details-field quote-field" + (validationErrors.details ? " has-error" : "")}><span className="form-label-text">{t.form.details} <span aria-hidden="true">*</span></span><textarea name="details" rows={5} minLength={10} maxLength={2000} onChange={(event) => { setDetailLength(event.target.value.length); clearFieldError("details"); }} placeholder={t.form.detailsPlaceholder} required aria-invalid={Boolean(validationErrors.details)} aria-describedby={validationErrors.details ? "contact-error-details" : undefined} />{validationErrors.details && <small className="contact-field-error" id="contact-error-details" role="alert">{validationErrors.details}</small>}</label>
            <span className="form-counter" aria-live="polite">{detailLength}/2000</span>

            <section className="contact-attachments" aria-labelledby="contact-attachments-title">
              <div className="contact-attachments-heading">
                <div>
                  <h3 id="contact-attachments-title">{t.form.attachments}</h3>
                  <p>{t.form.attachmentsHint}</p>
                </div>
                <span className="contact-attachments-count">{attachments.length}/3</span>
              </div>
              {imageUploadEnabled ? (
                <div className="contact-attachment-picker">
                  <label className={"contact-attachment-add" + (attachments.length >= MAX_ATTACHMENTS || status === "sending" ? " is-disabled" : "")}>
                    <input ref={fileInputRef} type="file" accept={IMAGE_TYPES} multiple disabled={attachments.length >= MAX_ATTACHMENTS || status === "sending"} onChange={handleImageSelection}/>
                    <span aria-hidden="true">＋</span>
                    <strong>{t.form.attachmentsAdd}</strong>
                  </label>
                  {attachments.length > 0 && <div className="contact-attachment-grid">
                    {attachments.map((attachment, index) => <figure key={attachment.id} className={"contact-attachment-card is-" + attachment.uploadState}>
                      <img src={attachment.previewUrl} alt={lang === "ar" ? "معاينة الصورة " + (index + 1) : "Aperçu de l’image " + (index + 1)} />
                      <figcaption>
                        <span>{imageSizeLabel(attachment.file.size)}</span>
                        <button type="button" onClick={() => removeAttachment(attachment.id)}
                          disabled={status === "sending" || attachment.uploadState === "preparing" || attachment.uploadState === "uploading"}
                          aria-label={t.form.attachmentsRemove}>×</button>
                      </figcaption>
                      {attachment.uploadState === "preparing" && <small className="is-uploading">{lang === "ar" ? "جارٍ تجهيز الصورة..." : "Préparation de l’image..."}</small>}
                      {attachment.uploadState === "uploading" && <>
                        <div className="contact-attachment-progress" role="progressbar" aria-label={lang === "ar" ? "تقدم رفع الصورة" : "Progression du téléversement"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={attachment.progress}>
                          <span style={{ width: attachment.progress + "%" }}/>
                        </div>
                        <small className="is-uploading">{lang === "ar" ? "جارٍ الرفع" : "Téléversement"} · {attachment.progress}%</small>
                      </>}
                      {attachment.uploadState === "uploaded" && <small className="is-uploaded">{lang === "ar" ? "تم الرفع بنجاح" : "Téléversée"}</small>}
                      {attachment.uploadState === "error" && <div className="contact-attachment-error">
                        <small>{attachment.error || uploadFailureMessage()}</small>
                        <button type="button" onClick={() => retryAttachment(attachment.id)}>{lang === "ar" ? "إعادة المحاولة" : "Réessayer"}</button>
                      </div>}
                    </figure>)}
                  </div>}
                </div>
              ) : (
                <p className="contact-attachment-unavailable">{t.form.attachmentsUnavailable}</p>
              )}
              {attachmentError && <p className="form-status error" role="alert">{attachmentError}</p>}
            </section>

            {!enquiryServiceEnabled && <p className="form-note">{t.common.formPending}</p>}
            {status === "error" && <p className="form-status error" role="alert">{formError || t.common.failed}</p>}
            <button className="button button-navy form-submit" type="submit" disabled={!enquiryServiceEnabled || status === "sending" || attachments.some((item) => item.uploadState === "preparing" || item.uploadState === "uploading")} aria-busy={status === "sending" || attachments.some((item) => item.uploadState === "preparing" || item.uploadState === "uploading")}>
              {status === "sending" ? t.common.sending
                : attachments.some((item) => item.uploadState === "preparing" || item.uploadState === "uploading")
                  ? (lang === "ar" ? "جارٍ رفع الصور..." : "Téléversement des images...")
                  : t.common.send}
            </button>
          </div>
          {status === "sent" && (
            <div ref={successPanelRef} className="form-success-panel" role="status" aria-live="polite" tabIndex={-1}>
              <span className="form-success-mark" aria-hidden="true">
                <svg viewBox="0 0 48 48" focusable="false">
                  <circle cx="24" cy="24" r="21" />
                  <path d="m14.5 24.5 6.2 6.2 13-14" />
                </svg>
              </span>
              <h2>{t.common.sentTitle}</h2>
              <p>{t.common.sent}</p>
              <button className="form-success-restart" type="button" onClick={() => setStatus("idle")}>
                {t.common.sendAnother}
              </button>
            </div>
          )}
        </form>
      </div>
    </section>
    {status === "sending" && createPortal(
      <div className="contact-submission-overlay" role="status" aria-live="assertive" aria-busy="true" dir={lang === "ar" ? "rtl" : "ltr"}>
        <div className="contact-submission-content">
          <div className="contact-submission-logo-frame" aria-hidden="true">
            <span className="contact-submission-orbit" />
            <img
              className="contact-submission-logo"
              src={`${import.meta.env.BASE_URL}assets/dmc-logo-horizontal-white.svg`}
              alt=""
            />
          </div>
          <p className="contact-submission-message">{t.common.sending}</p>
          <div className="contact-submission-progress" aria-hidden="true"><span /></div>
        </div>
      </div>,
      document.body
    )}
  </>;
}
