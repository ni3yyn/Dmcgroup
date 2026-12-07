import { Link } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import { ContactStrip } from "../components/sections/ContactStrip";
import { DetailBullet, ServiceIllustration, type ServiceArtKind } from "../components/brand/BrandGraphics";

export default function ServicesPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.services;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section section-services-detail"><div className="container">
      {t.services.map((service) => <article className="service-detail" id={service.id} key={service.id}>
        <div className="service-detail-aside"><span>{service.number}</span><ServiceIllustration kind={service.id as ServiceArtKind} className="service-detail-illustration" /><i /></div>
        <div className="service-detail-body"><h2>{service.title}</h2><p className="service-detail-summary">{service.summary}</p>
          <ul>{service.items.map((item) => <li key={item}><DetailBullet />{item}</li>)}</ul>
          <Link className="text-link service-detail-link" to={localizedPath(lang, "/services/" + service.id)}>{t.common.viewDetails}<span>↗</span></Link>
        </div>
      </article>)}
      <p className="scope-note">{lang === "ar" ? "تُحدد تفاصيل كل خدمة ونطاق تنفيذها وفق طبيعة الموقع والاتفاق والاختصاصات والمعدات المتوفرة." : "Les détails et le périmètre de chaque prestation sont définis selon le site, l'accord conclu, les compétences et les équipements disponibles."}</p>
    </div></section>
    <ContactStrip />
  </>;
}
