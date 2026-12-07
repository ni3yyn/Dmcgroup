import { Link } from "react-router-dom";
import { ServiceCardFrame, ServiceIllustration, type ServiceArtKind } from "../brand/BrandGraphics";

type ServiceCardData = {
  id: string;
  title: string;
  summary: string;
};

type ServiceCardProps = {
  service: ServiceCardData;
  ctaLabel: string;
};

export default function ServiceCard({ service, ctaLabel }: ServiceCardProps) {
  return (
    <Link className="service-card" to="/services">
      <ServiceCardFrame />
      <span className="service-art-wrap">
        <ServiceIllustration kind={service.id as ServiceArtKind} />
      </span>
      <h3>{service.title}</h3>
      <p>{service.summary}</p>
      <span className="card-link">
        <span>{ctaLabel}</span>
        <span className="card-link-arrow" aria-hidden="true">↗</span>
      </span>
    </Link>
  );
}
