import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { SectionHeading } from "../common/SectionHeading";
import ServiceCard from "../cards/ServiceCard";
import "./home-services.css";
import "../cards/service-cards.css";

export default function HomeServices() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <section className="section section-services">
    <div className="container">
      <SectionHeading eyebrow={t.home.servicesEyebrow} title={t.home.servicesTitle} text={t.home.servicesText} />
    </div>
    <div className="service-cards">
      {t.services.map((service, index) => <ServiceCard key={service.id} service={service} ctaLabel={t.common.viewDetails} seed={index + 1} />)}
    </div>
    <div className="container">
      <div className="section-link-row">
        <Link className="text-link" to={localizedPath(lang, "/services")}>{t.common.allServices}<span>↗</span></Link>
      </div>
    </div>
  </section>;
}
