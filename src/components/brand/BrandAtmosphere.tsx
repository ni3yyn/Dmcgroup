import { useId } from "react";

export type BrandAtmosphereTone = "light" | "dark";
export type BrandAtmospherePlacement = "card" | "hero" | "page-hero-grid";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
  placement?: BrandAtmospherePlacement;
};

/*
 * Keep the original two-tone DMC atmosphere artwork separate from the
 * refreshed primary logo. The navy/gold split and CSS-controlled scale,
 * crop and fade are intentional parts of the original visual system.
 */
export function BrandAtmosphere({
  tone = "light",
  placement = "card",
}: BrandAtmosphereProps) {
  const patternId = "dmc-mark-grid-" + useId().replace(/:/g, "");

  return (
    <span
      className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone + " dmc-brand-atmosphere--" + placement}
      aria-hidden="true"
    >
      {placement === "page-hero-grid" ? (
        <svg viewBox="0 0 300 255" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={patternId} width="100" height="85" patternUnits="userSpaceOnUse">
              <path fill="#1b3047" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
              <path fill="#b68e61" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
            </pattern>
          </defs>
          <rect width="300" height="255" fill={"url(#" + patternId + ")"} />
        </svg>
      ) : (
        <svg viewBox="0 0 100 85" preserveAspectRatio="xMidYMid meet" xmlns="http://www.w3.org/2000/svg">
          <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
          <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
        </svg>
      )}
    </span>
  );
}
