export type BrandAtmosphereTone = "light" | "dark";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
};

/*
 * DMC GLOBAL ABSTRACT ATMOSPHERE
 *
 * This is the single visual source of truth for the brand's abstract background.
 * Edit this file only to adjust:
 *   - palette / opacity: .dmc-brand-atmosphere--light and --dark
 *   - inclination: patternTransform and the rotated SVG group
 *   - repeat scale: pattern width and height
 *   - fade direction: html[dir] selectors below
 *
 * Always full bleed. No panel, container, border, frame, divider, or layout column.
 */
const ATMOSPHERE_STYLES = `
.dmc-brand-atmosphere {
  position: absolute;
  z-index: 0;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  overflow: hidden;
  pointer-events: none;
}
.dmc-brand-atmosphere svg {
  display: block;
  width: 100%;
  height: 100%;
}
.dmc-brand-atmosphere--light {
  color: rgba(16,31,53,.25);
  opacity: .86;
  mask-image: linear-gradient(270deg, #000 0%, rgba(0,0,0,.76) 44%, transparent 100%);
}
html[dir="rtl"] .dmc-brand-atmosphere--light {
  mask-image: linear-gradient(90deg, #000 0%, rgba(0,0,0,.76) 44%, transparent 100%);
}
.dmc-brand-atmosphere--dark {
  color: rgba(223,200,158,.28);
  opacity: .66;
  mask-image: linear-gradient(270deg, #000 0%, rgba(0,0,0,.76) 44%, transparent 100%);
}
html[dir="rtl"] .dmc-brand-atmosphere--dark {
  mask-image: linear-gradient(90deg, #000 0%, rgba(0,0,0,.76) 44%, transparent 100%);
}
.dmc-brand-atmosphere .atmosphere-diamond {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
}
.dmc-brand-atmosphere .atmosphere-diamond-inner {
  fill: none;
  stroke: currentColor;
  stroke-width: .65;
  opacity: .72;
}
.dmc-brand-atmosphere .atmosphere-axis {
  fill: none;
  stroke: currentColor;
  stroke-width: 1.2;
  opacity: .34;
}
.dmc-brand-atmosphere .atmosphere-orbit {
  fill: none;
  stroke: currentColor;
  stroke-width: 1;
  opacity: .54;
}
.dmc-brand-atmosphere .atmosphere-datum {
  fill: currentColor;
}
.public-article-hero--immersive .dmc-brand-atmosphere {
  z-index: 2;
}
.public-article-hero--immersive .public-article-hero-inner {
  z-index: 3;
}
@media (max-width: 760px) {
  .dmc-brand-atmosphere--light { opacity: .62; }
  .dmc-brand-atmosphere--dark { opacity: .46; }
}
`;

export function BrandAtmosphere({ tone = "light" }: BrandAtmosphereProps) {
  return (
    <>
      <style>{ATMOSPHERE_STYLES}</style>
      <div className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone} aria-hidden="true">
        <svg viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <pattern id="dmc-atmosphere-repeat" width="124" height="124" patternUnits="userSpaceOnUse" patternTransform="rotate(-24)">
              <path className="atmosphere-diamond" d="M62 4L120 62L62 120L4 62Z" />
              <path className="atmosphere-diamond-inner" d="M62 29L95 62L62 95L29 62Z" />
              <path className="atmosphere-axis" d="M62 0V4M62 120V124M0 62H4M120 62H124" />
              <circle className="atmosphere-datum" cx="62" cy="62" r="1.8" />
            </pattern>
          </defs>
          <rect width="1600" height="420" fill="url(#dmc-atmosphere-repeat)" />
          <g transform="rotate(-19 800 210)">
            <path className="atmosphere-axis" d="M-180 430L520-270M-40 520L660-180M900 610L1590-80M1060 700L1750 10" />
            <path className="atmosphere-orbit" d="M1000-170L1370 200L1000 570L630 200Z" />
            <path className="atmosphere-diamond-inner" d="M1000-72L1272 200L1000 472L728 200Z" />
            <path className="atmosphere-orbit" d="M1000 18L1182 200L1000 382L818 200Z" />
            <circle className="atmosphere-datum" cx="1000" cy="200" r="4" />
            <path className="atmosphere-axis" d="M1210-60L1510 240M1160-10L1460 290" />
          </g>
        </svg>
      </div>
    </>
  );
}
