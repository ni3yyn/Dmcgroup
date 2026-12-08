import { Link } from "react-router-dom";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { ServiceCardFrame, ServiceIllustration, type ServiceArtKind } from "../brand/BrandGraphics";
import { BrandAtmosphere } from "../brand/BrandAtmosphere";

type ServiceCardData = { id: string; title: string; summary: string };
type ServiceCardProps = { service: ServiceCardData; ctaLabel: string };

export default function ServiceCard({ service, ctaLabel }: ServiceCardProps) {
  const { lang } = useSiteLanguage();
  return (
    <Link className="service-card" to={localizedPath(lang, "/services/" + service.id)} aria-label={ctaLabel + ": " + service.title}>
      <BrandAtmosphere tone="light" />
      <ServiceCardFrame />
      <span className="service-art-wrap"><ServiceIllustration kind={service.id as ServiceArtKind} /></span>
      <h3>{service.title}</h3><p>{service.summary}</p>
      <span className="card-link"><span>{ctaLabel}</span><span className="card-link-arrow" aria-hidden="true">↗</span></span>
    </Link>
  );
}
