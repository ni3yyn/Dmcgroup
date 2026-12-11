import { Link } from "react-router-dom";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { BannerAtmosphere } from "../brand/BannerAtmosphere";

type ServiceId = "cleaning" | "construction" | "maintenance" | "real-estate";
type ServiceCardData = { id: ServiceId; title: string; summary: string };
type ServiceCardProps = { service: ServiceCardData; ctaLabel: string; seed: number };
type IconKind = "mop" | "hardhat" | "wrench" | "building";

const iconByService: Record<ServiceId, IconKind> = {
  cleaning: "mop",
  construction: "hardhat",
  maintenance: "wrench",
  "real-estate": "building",
};

function ServiceConceptIcon({ kind }: { kind: IconKind }) {
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {kind === "mop" && (
        <>
          <path d="M16 3V16" />
          <path d="M9 16H23V20H9Z" />
          <path d="M11 20L9.5 28M13.5 20L13 28M16 20V28.5M18.5 20L19 28M21 20L22.5 28" />
          <path className="f" d="M25 3.5L26.2 5.8L28.5 7L26.2 8.2L25 10.5L23.8 8.2L21.5 7L23.8 5.8Z" />
          <path className="f" d="M7 7L7.7 8.3L9 9L7.7 9.7L7 11L6.3 9.7L5 9L6.3 8.3Z" />
        </>
      )}
      {kind === "hardhat" && (
        <>
          <path d="M7 22A9 12 0 0 1 25 22" />
          <path d="M4 22H28V25.5H4Z" />
          <path d="M13 10.7V22M19 10.7V22" />
        </>
      )}
      {kind === "wrench" && (
        <g transform="rotate(45 16 16)">
          <path d="M13 2.5V8H19V2.5L22.5 4.5V11L19 14V28A3 3 0 0 1 13 28V14L9.5 11V4.5Z" />
          <circle cx="16" cy="26.5" r="1" />
        </g>
      )}
      {kind === "building" && (
        <>
          <path d="M8 28V5H20V28M20 13H26V28M4 28H28" />
          <path d="M12.5 28V23H15.5V28" />
          <g className="f">
            <rect x="10.5" y="8.5" width="2.5" height="2.5" />
            <rect x="15.5" y="8.5" width="2.5" height="2.5" />
            <rect x="10.5" y="13" width="2.5" height="2.5" />
            <rect x="15.5" y="13" width="2.5" height="2.5" />
            <rect x="10.5" y="17.5" width="2.5" height="2.5" />
            <rect x="15.5" y="17.5" width="2.5" height="2.5" />
            <rect x="21.75" y="16.5" width="2.5" height="2.5" />
            <rect x="21.75" y="21" width="2.5" height="2.5" />
          </g>
        </>
      )}
    </svg>
  );
}

export default function ServiceCard({ service, ctaLabel }: ServiceCardProps) {
  const { lang } = useSiteLanguage();
  return (
    <article className="card">
      <div className="flood" aria-hidden="true" />
      <BannerAtmosphere variant="card" />
      <div className="body">
        <div className="icon" aria-hidden="true">
          <ServiceConceptIcon kind={iconByService[service.id]} />
        </div>
        <h3>{service.title}</h3>
        <p>{service.summary}</p>
        <div className="spacer" />
        <Link
          className="btn"
          to={localizedPath(lang, "/services/" + service.id)}
          aria-label={ctaLabel + ": " + service.title}
        >
          <span>{ctaLabel}</span>
        </Link>
      </div>
    </article>
  );
}
