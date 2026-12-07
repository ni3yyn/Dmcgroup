import { Link, Navigate, useParams } from "react-router-dom";
import { content, serviceDetails } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import PhotoSlot from "../components/common/PhotoSlot";
import { ContactStrip } from "../components/sections/ContactStrip";
import { ServiceIllustration, type ServiceArtKind } from "../components/brand/BrandGraphics";

const ids = ["cleaning", "construction", "maintenance", "real-estate"] as const;
type ServiceId = typeof ids[number];

export default function ServiceDetailPage() {
  const { serviceId } = useParams<{ serviceId: string }>();
  const { lang } = useSiteLanguage();
  if (!ids.includes(serviceId as ServiceId)) return <Navigate to={localizedPath(lang, "/services")} replace />;
  const id = serviceId as ServiceId;
  const t = content[lang];
  const service = t.services.find((item) => item.id === id)!;
  const detail = serviceDetails[lang][id];
  return <>
    <PageIntro eyebrow={service.title} title={service.title} text={detail.intro} />
    <section className="section service-story"><div className="container">
      <div className="service-story-heading">
        <div><span className="service-story-number">{service.number} / 04</span><h2>{lang === "ar" ? "ما يشمله نطاق العمل" : "Ce que comprend la prestation"}</h2></div>
        <ServiceIllustration kind={id as ServiceArtKind} className="service-story-art" />
      </div>
      <p className="service-story-overview">{detail.overview}</p>
      <div className="service-story-grid">
        {detail.sections.map((section, index) => <article className="service-story-item" key={section.title}><span>0{index + 1}</span><h3>{section.title}</h3><p>{section.text}</p></article>)}
      </div>
    </div></section>
    <section className="section service-photo-section"><div className="container">
      <div className="section-heading"><div><h2>{lang === "ar" ? "صور من طبيعة الأعمال" : "Aperçu des interventions"}</h2></div><p>{lang === "ar" ? "هذه مواضع مخصصة للصور وليست صوراً لمشاريع منفذة. ستُضاف الصور الفعلية بعد توثيقها واعتماد نشرها." : "Ces emplacements sont réservés aux photos et ne représentent pas des réalisations. Les images réelles seront ajoutées après documentation et autorisation."}</p></div>
      <div className="service-photo-grid">{detail.photos.map((photo, index) => <PhotoSlot key={photo} title={photo} category={service.title} index={index} />)}</div>
      <Link className="text-link service-back-link" to={localizedPath(lang, "/services")}>{lang === "ar" ? "استعراض الخدمات الأخرى" : "Voir les autres services"} <span>↗</span></Link>
    </div></section>
    <ContactStrip />
  </>;
}
