import { useId } from "react";

export type BrandAtmosphereTone = "light" | "dark";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
};

/*
 * DMC RIBBON ATMOSPHERE
 *
 * Single source of truth for the site's full-bleed brand artwork.
 * Adjust the SVG paths, repeat density, angle, palette and opacity here only.
 * The motif is derived from the folded ribbon mark and is intentionally free of
 * panels, frames, borders, cards or separate background blocks.
 */
const ATMOSPHERE_STYLES = `
.dmc-brand-atmosphere {
  position: absolute;
  z-index: 0;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}
.dmc-brand-atmosphere svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.dmc-brand-atmosphere--light {
  color: rgba(16,31,53,.2);
  opacity: .92;
}
.dmc-brand-atmosphere--dark {
  color: rgba(215,183,121,.27);
  opacity: .78;
}
.dmc-brand-atmosphere .atmosphere-ribbon {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.dmc-brand-atmosphere .atmosphere-ribbon-fine {
  fill: none;
  stroke: currentColor;
  stroke-width: .7;
  stroke-linecap: round;
  opacity: .58;
}
.dmc-brand-atmosphere .atmosphere-orbit {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.1;
  opacity: .42;
}
.dmc-brand-atmosphere .atmosphere-datum {
  fill: currentColor;
}
html[dir="rtl"] .dmc-brand-atmosphere svg {
  transform: scaleX(-1);
}
.public-article-hero--immersive .dmc-brand-atmosphere {
  z-index: 2;
}
.public-article-hero--immersive .public-article-hero-inner {
  z-index: 3;
}
@media (max-width: 760px) {
  .dmc-brand-atmosphere--light { opacity: .66; }
  .dmc-brand-atmosphere--dark { opacity: .5; }
}
`;

export function BrandAtmosphere({ tone = "light" }: BrandAtmosphereProps) {
  const patternId = "dmc-ribbon-atmosphere-" + useId().replace(/:/g, "");
  return (
    <>
      <style>{ATMOSPHERE_STYLES}</style>
      <div className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone} aria-hidden="true">
        <svg viewBox="0 0 1600 520" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id={patternId} width="360" height="250" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)">
              <path className="atmosphere-ribbon" d="M-72 244C-12 198 38 141 77 76C115 12 164 -18 221 -10C246 -6 263 10 271 31" />
              <path className="atmosphere-ribbon" d="M-36 277C24 230 74 174 113 109C151 45 200 15 257 23C282 27 299 43 307 64" />
              <path className="atmosphere-ribbon-fine" d="M0 310C60 263 110 207 149 142C187 78 236 48 293 56C318 60 335 76 343 97" />
              <path className="atmosphere-ribbon-fine" d="M-90 207L-70 222M-52 157L-31 172M-14 107L7 122" />
            </pattern>
          </defs>
          <rect width="1600" height="520" fill={"url(#" + patternId + ")"} />
          <g transform="rotate(-18 800 260)">
            <path className="atmosphere-orbit" d="M920 -210C1135 -65 1220 66 1150 190C1082 309 1152 429 1370 600" />
            <path className="atmosphere-ribbon" d="M1000 -235C1201 -83 1285 53 1212 184C1140 313 1213 446 1430 620" />
            <path className="atmosphere-ribbon-fine" d="M1080 -270C1280 -116 1363 23 1290 153C1218 283 1292 418 1508 594" />
            <path className="atmosphere-orbit" d="M1190 -170C1390 -18 1474 120 1402 250C1330 380 1404 515 1620 690" />
            <path className="atmosphere-ribbon-fine" d="M-180 478C80 270 192 90 280 -120" />
            <path className="atmosphere-ribbon-fine" d="M-95 545C165 337 277 157 365 -53" />
            <circle className="atmosphere-datum" cx="1210" cy="178" r="3.2" />
            <circle className="atmosphere-datum" cx="1274" cy="146" r="1.8" />
          </g>
        </svg>
      </div>
    </>
  );
}
