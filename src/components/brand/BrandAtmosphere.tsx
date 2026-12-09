import { useId } from "react";

export type BrandAtmosphereTone = "light" | "dark";
export type BrandAtmospherePlacement = "card" | "hero" | "page-hero-grid";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
  placement?: BrandAtmospherePlacement;
};

/** Shared DMC symbol treatment. The exact supplied emblem is reused in every placement. */
export function BrandAtmosphere({
  tone = "light",
  placement = "card",
}: BrandAtmosphereProps) {
  const patternId = "dmc-brand-grid-" + useId().replace(/:/g, "");
  const markHref = tone === "dark"
    ? import.meta.env.BASE_URL + "assets/dmc-logo-mark-white.svg"
    : import.meta.env.BASE_URL + "assets/dmc-logo-mark-navy.svg";

  return (
    <span
      className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone + " dmc-brand-atmosphere--" + placement}
      aria-hidden="true"
    >
      {placement === "page-hero-grid" ? (
        <svg viewBox="0 0 300 270" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={patternId} width="100" height="90" patternUnits="userSpaceOnUse">
              <image href={markHref} x="0" y="0" width="100" height="90" preserveAspectRatio="xMidYMid meet" />
            </pattern>
          </defs>
          <rect width="300" height="270" fill={"url(#" + patternId + ")"} />
        </svg>
      ) : (
        <svg viewBox="0 0 100 90" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
          <image href={markHref} x="0" y="0" width="100" height="90" preserveAspectRatio="xMidYMid meet" />
        </svg>
      )}
    </span>
  );
}
