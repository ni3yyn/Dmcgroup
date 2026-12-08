import { useId } from "react";

export type BrandAtmosphereTone = "light" | "dark";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
};

/*
 * DMC CARD-SIDE ATMOSPHERE
 * A narrow, softly faded edge treatment based on the exact four-column mark.
 * Placement and fade are controlled centrally in brand-layout.css.
 */
export function BrandAtmosphere({ tone = "light" }: BrandAtmosphereProps) {
  const patternId = "dmc-card-atmosphere-" + useId().replace(/:/g, "");

  return (
    <span className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone} aria-hidden="true">
      <svg viewBox="0 0 64 300" preserveAspectRatio="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id={patternId} width="64" height="92" patternUnits="userSpaceOnUse">
            <g transform="translate(3 15) scale(.58)">
              <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
              <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
            </g>
          </pattern>
        </defs>
        <rect width="64" height="300" fill={"url(#" + patternId + ")"} />
      </svg>
    </span>
  );
}
