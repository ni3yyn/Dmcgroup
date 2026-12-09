import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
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

const MAX_ATTACHMENTS = 3;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"].join(",");

type ContactAttachment = {
  id: string;
  file: File;
  previewUrl: string;
  uploadedUrl?: string;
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
  const [preparingImages, setPreparingImages] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(0);
  const [attachmentError, setAttachmentError] = useState("");
  const [formError, setFormError] = useState("");
  const attachmentRef = useRef(attachments);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    attachmentRef.current = attachments;
  }, [attachments]);

  useEffect(() => () => {
    attachmentRef.current.forEach((item) => URL.revokeObjectURL(item.previewUrl));
  }, []);

  function clearAttachments() {
    attachments.forEach((item) => URL.revokeObjectURL(item.previewUrl));
    attachmentRef.current = [];
    setAttachments([]);
    setAttachmentError("");
    setPreparingImages(false);
    setUploadingImage(0);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handleImageSelection(event: ChangeEvent<HTMLInputElement>) {
    const selectedFiles = Array.from(event.target.files || []);
    event.target.value = "";
    if (!selectedFiles.length || preparingImages || status === "sending") return;

    const remaining = MAX_ATTACHMENTS - attachments.length;
    if (remaining <= 0) {
      setAttachmentError(t.form.attachmentsLimit);
      return;
    }

    setAttachmentError("");
    setPreparingImages(true);
    const accepted = selectedFiles.slice(0, remaining);
    if (selectedFiles.length > remaining) setAttachmentError(t.form.attachmentsLimit);
    const prepared: ContactAttachment[] = [];

    for (const file of accepted) {
      if (!IMAGE_TYPES.split(",").includes(file.type)) {
        setAttachmentError(t.form.attachmentsTypeError);
        continue;
      }
      if (file.size > MAX_ENQUIRY_IMAGE_SIZE) {
        setAttachmentError(t.form.attachmentsSizeError);
        continue;
      }
      try {
        const compressed = await compressEnquiryImage(file);
        prepared.push({
          id: crypto.randomUUID(),
          file: compressed,
          previewUrl: URL.createObjectURL(compressed),
        });
      } catch (error) {
        const code = error instanceof Error ? error.message : "";
        const message = code === "IMAGE_FILE_TOO_LARGE" ? t.form.attachmentsSizeError
          : code === "IMAGE_TYPE_NOT_SUPPORTED" ? t.form.attachmentsTypeError
          : t.form.attachmentsProcessingError;
        setAttachmentError(message);
      }
    }

    setAttachments((current) => [...current, ...prepared].slice(0, MAX_ATTACHMENTS));
    setPreparingImages(false);
  }

  function removeAttachment(id: string) {
    const item = attachments.find((attachment) => attachment.id === id);
    if (item) URL.revokeObjectURL(item.previewUrl);
    setAttachments((current) => current.filter((attachment) => attachment.id !== id));
    setAttachmentError("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "sending" || preparingImages) return;
    const form = event.currentTarget;
    if (!form.reportValidity()) return;

    const values = new FormData(form);
    // Quiet honeypot: bots see a successful response without creating a lead.
    if (String(values.get("website") || "").trim()) {
      clearAttachments();
      setStatus("sent");
      form.reset();
      setDetailLength(0);
      return;
    }

    if (attachments.length && !imageUploadEnabled) {
      setAttachmentError(t.form.attachmentsUnavailable);
      return;
    }

    setStatus("sending");
    setFormError("");
    setUploadingImage(0);
    try {
      const uploadedUrls: string[] = [];
      for (let index = 0; index < attachments.length; index += 1) {
        const attachment = attachments[index];
        if (attachment.uploadedUrl) {
          uploadedUrls.push(attachment.uploadedUrl);
        } else {
          setUploadingImage(index + 1);
          const uploaded = await uploadEnquiryImage(attachment.file);
          uploadedUrls.push(uploaded.secureUrl);
          setAttachments((current) => current.map((item) =>
            item.id === attachment.id ? { ...item, uploadedUrl: uploaded.secureUrl } : item
          ));
        }
      }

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
        attachments: uploadedUrls,
      });
      clearAttachments();
      setStatus("sent");
      form.reset();
      setDetailLength(0);
    } catch {
      setFormError(t.common.failed);
      setStatus("error");
    } finally {
      setUploadingImage(0);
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

        <form className={"quote-form" + (status === "sent" ? " is-sent" : "")} onSubmit={handleSubmit}>
          <div className="quote-form-fields" aria-hidden={status === "sent"}>
            <div className="form-honeypot" aria-hidden="true"><label>Website<input name="website" tabIndex={-1} autoComplete="off"/></label></div>
            <div className="contact-form-heading">
              <h2>{lang === "ar" ? "بيانات الطلب" : "Votre demande"}</h2>
              <p>{lang === "ar" ? "أكمل البيانات الأساسية، ويمكنك إرفاق صور توضح حالة الموقع." : "Renseignez les informations essentielles et ajoutez des photos du site si nécessaire."}</p>
            </div>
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
            <label className="contact-details-field"><span className="form-label-text">{t.form.details} <span aria-hidden="true">*</span></span><textarea name="details" rows={5} minLength={10} maxLength={2000} onChange={(event) => setDetailLength(event.target.value.length)} placeholder={t.form.detailsPlaceholder} required /></label>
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
                  <label className={"contact-attachment-add" + (attachments.length >= MAX_ATTACHMENTS || preparingImages || status === "sending" ? " is-disabled" : "")}>
                    <input ref={fileInputRef} type="file" accept={IMAGE_TYPES} multiple disabled={attachments.length >= MAX_ATTACHMENTS || preparingImages || status === "sending"} onChange={handleImageSelection}/>
                    <span aria-hidden="true">＋</span>
                    <strong>{preparingImages ? t.form.attachmentsCompressing : t.form.attachmentsAdd}</strong>
                  </label>
                  {attachments.length > 0 && <div className="contact-attachment-grid">
                    {attachments.map((attachment, index) => <figure key={attachment.id} className="contact-attachment-card">
                      <img src={attachment.previewUrl} alt={lang === "ar" ? "معاينة الصورة " + (index + 1) : "Aperçu de l’image " + (index + 1)} />
                      <figcaption>
                        <span>{imageSizeLabel(attachment.file.size)}</span>
                        <button type="button" onClick={() => removeAttachment(attachment.id)} disabled={status === "sending"} aria-label={t.form.attachmentsRemove}>×</button>
                      </figcaption>
                      {attachment.uploadedUrl && <small>{lang === "ar" ? "تم الرفع" : "Téléversée"}</small>}
                    </figure>)}
                  </div>}
                </div>
              ) : (
                <p className="contact-attachment-unavailable">{t.form.attachmentsUnavailable}</p>
              )}
              {preparingImages && <p className="contact-attachment-feedback" role="status">{t.form.attachmentsCompressing}</p>}
              {uploadingImage > 0 && <p className="contact-attachment-feedback" role="status">{t.form.attachmentsUploading} {uploadingImage}/{attachments.length}</p>}
              {attachmentError && <p className="form-status error" role="alert">{attachmentError}</p>}
            </section>

            {!enquiryServiceEnabled && <p className="form-note">{t.common.formPending}</p>}
            {status === "error" && <p className="form-status error" role="alert">{formError || t.common.failed}</p>}
            <button className="button button-navy form-submit" type="submit" disabled={!enquiryServiceEnabled || status === "sending" || preparingImages} aria-busy={status === "sending"}>
              {status === "sending" ? (attachments.length ? t.form.attachmentsSending : t.common.sending) : t.common.send}
              <span aria-hidden="true">↗</span>
            </button>
          </div>
          {status === "sent" && (
            <div className="form-success-panel" role="status" aria-live="polite">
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
      </div>
    </section>
  </>;
}
