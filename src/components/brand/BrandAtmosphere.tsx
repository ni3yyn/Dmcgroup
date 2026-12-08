import { useId } from "react";

export type BrandAtmosphereTone = "light" | "dark";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
};

/*
 * DMC COLUMN ATMOSPHERE
 *
 * Single source of truth for the site's full-bleed brand artwork.
 * Adjust the mark geometry, repeat density, angle, palette and opacity here only.
 * The motif follows the four rising columns of the selected DMC symbol. It remains
 * integrated into the page background, without panels, frames, borders or cards.
 */
const ATMOSPHERE_STYLES = [
  ".dmc-brand-atmosphere {",
  "  position: absolute;",
  "  z-index: 0;",
  "  inset: 0;",
  "  width: 100%;",
  "  height: 100%;",
  "  overflow: hidden;",
  "  pointer-events: none;",
  "}",
  ".dmc-brand-atmosphere svg {",
  "  display: block;",
  "  width: 100%;",
  "  height: 100%;",
  "  overflow: visible;",
  "}",
  ".dmc-brand-atmosphere--light { opacity: .94; }",
  ".dmc-brand-atmosphere--dark { opacity: .82; }",
  ".dmc-brand-atmosphere .atmosphere-navy { fill: #1b3047; opacity: .105; }",
  ".dmc-brand-atmosphere .atmosphere-gold { fill: #b68e61; opacity: .17; }",
  ".dmc-brand-atmosphere--dark .atmosphere-navy { fill: #f7f6f2; opacity: .13; }",
  ".dmc-brand-atmosphere--dark .atmosphere-gold { fill: #b68e61; opacity: .2; }",
  ".dmc-brand-atmosphere .atmosphere-overscale { opacity: .72; }",
  "html[dir=\"rtl\"] .dmc-brand-atmosphere svg { transform: scaleX(-1); }",
  ".public-article-hero--immersive .dmc-brand-atmosphere { z-index: 2; }",
  ".public-article-hero--immersive .public-article-hero-inner { z-index: 3; }",
  "@media (max-width: 760px) {",
  "  .dmc-brand-atmosphere--light { opacity: .7; }",
  "  .dmc-brand-atmosphere--dark { opacity: .56; }",
  "}",
].join("\n");

export function BrandAtmosphere({ tone = "light" }: BrandAtmosphereProps) {
  const patternId = "dmc-column-atmosphere-" + useId().replace(/:/g, "");

  return (
    <>
      <style>{ATMOSPHERE_STYLES}</style>
      <div className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone} aria-hidden="true">
        <svg viewBox="0 0 1600 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern
              id={patternId}
              width="410"
              height="300"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(-16)"
            >
              <g transform="translate(28 -8) scale(3.2)">
                <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
                <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
              </g>
            </pattern>
          </defs>

          <rect width="1600" height="520" fill={"url(#" + patternId + ")"} />

          <g className="atmosphere-overscale" transform="translate(1120 -245) rotate(-16 50 43) scale(8.2)">
            <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
            <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
          </g>

          <g className="atmosphere-overscale" transform="translate(-235 282) rotate(-16 50 43) scale(4.3)">
            <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
            <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
          </g>
        </svg>
      </div>
    </>
  );
}
