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
        <div><span className="service-story-number">{service.number} / 04</span><h2>{lang === "ar" ? "خدمة تبدأ بفهم احتياج المكان" : "Une prestation pensée pour le lieu"}</h2></div>
        <ServiceIllustration kind={id as ServiceArtKind} className="service-story-art" />
      </div>
      <p className="service-story-overview">{detail.overview}</p>
      <div className="service-story-grid">
        {detail.sections.map((section, index) => <article className="service-story-item" key={section.title}><span>0{index + 1}</span><h3>{section.title}</h3><p>{section.text}</p></article>)}
      </div>
    </div></section>
    <section className="section service-photo-section"><div className="container">
      <div className="section-heading"><div><h2>{lang === "ar" ? "مساحات مخصصة للصور" : "En images"}</h2></div><p>{lang === "ar" ? "تُضاف هنا صور حقيقية ومعتمدة لهذه الخدمة." : "Des photos réelles et validées de cette prestation seront présentées ici."}</p></div>
      <div className="service-photo-grid">{detail.photos.map((photo, index) => <PhotoSlot key={photo} title={photo} category={service.title} index={index} />)}</div>
      <Link className="text-link service-back-link" to={localizedPath(lang, "/services")}>{lang === "ar" ? "العودة إلى جميع الخدمات" : "Retour à tous les services"} <span>↗</span></Link>
    </div></section>
    <ContactStrip />
  </>;
}
