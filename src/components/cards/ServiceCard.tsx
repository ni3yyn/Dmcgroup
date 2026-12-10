import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";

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

const MARK_STEP = 17;
const MARK_WIDTH = 17;

function smooth(start: number, end: number, value: number) {
  const t = Math.min(1, Math.max(0, (value - start) / (end - start)));
  return t * t * (3 - 2 * t);
}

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

export default function ServiceCard({ service, ctaLabel, seed }: ServiceCardProps) {
  const { lang } = useSiteLanguage();
  const cornerRef = useRef<HTMLDivElement>(null);
  const [cornerSize, setCornerSize] = useState(140);
  const markId = "service-mark-" + useId().replace(/:/g, "");

  useEffect(() => {
    const corner = cornerRef.current;
    if (!corner) return;

    const updateSize = () => {
      const nextSize = Math.round(corner.clientWidth);
      if (nextSize > 0) {
        setCornerSize((current) => current === nextSize ? current : nextSize);
      }
    };

    updateSize();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(updateSize);
    observer.observe(corner);
    return () => observer.disconnect();
  }, []);

  const marks = useMemo(() => {
    const result: { key: string; opacity: number; transform: string; lit: boolean }[] = [];
    for (let row = 0; row < 12; row += 1) {
      for (let column = row % 2; column < 12; column += 2) {
        const logicalX = 16 + column * MARK_STEP;
        const x = lang === "fr" ? cornerSize - logicalX : logicalX;
        const y = 15 + row * MARK_STEP;
        const distance = (logicalX + y) / cornerSize;
        const opacity = 0.96 * (1 - smooth(0.25, 1.1, distance));
        if (distance > 1.02 || opacity < 0.05) continue;

        const scale = (MARK_WIDTH / 100) * (1 - 0.42 * smooth(0.2, 1, distance));
        const lit = Math.abs(Math.sin(row * 127.1 + column * 311.7 + seed * 74.7) * 43758.5453) % 1 < 0.17;
        result.push({
          key: row + "-" + column,
          opacity,
          transform: "translate(" + x + " " + y + ") scale(" + scale.toFixed(4) + ") translate(-50 -42.5)",
          lit,
        });
      }
    }
    return result;
  }, [cornerSize, seed, lang]);

  return (
    <article className="card">
      <div className="flood" aria-hidden="true" />
      <div className="corner" ref={cornerRef} aria-hidden="true">
        <svg focusable="false">
          {marks.map((mark) => (
            <image
              key={mark.key}
              href={import.meta.env.BASE_URL + "assets/dmc-logo-mark-white.svg"}
              x="0"
              y="0"
              width="100"
              height="90"
              preserveAspectRatio="xMidYMid meet"
              className={mark.lit ? "lit" : undefined}
              opacity={mark.opacity.toFixed(3)}
              transform={mark.transform.replace("translate(-50 -42.5)", "translate(-50 -45)")}
            />
          ))}
        </svg>
      </div>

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
          <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
            <path d="M1.5 10.5L10.5 1.5M3.5 1.5h7v7" fill="none" stroke="currentColor" strokeWidth="1.5" />
          </svg>
        </Link>
      </div>
    </article>
  );
}
