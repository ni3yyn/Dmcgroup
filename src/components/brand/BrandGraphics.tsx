import type { ReactNode } from "react";

/*
 * Brand graphics: drop-in replacement. Exports, props and class names are unchanged,
 * so the existing stylesheet keeps working. Class roles:
 *
 *   art-outline    primary silhouette strokes
 *   art-structure  roof lines, cornices, sills (structural emphasis)
 *   art-panel      filled surfaces (glass, wall infill, plates). Use an opaque or
 *                  near-opaque fill: a few parts sit in front of other linework
 *   art-detail     secondary thin strokes (glass reflections, lattice, doors and windows)
 *   art-accent     the one animated "story" stroke per illustration (with art-draw)
 *   art-dot        small filled dots (beacon, indicator, knob)
 *   art-ring(-inner)  concentric circles (pipe flange)
 */

export type ServiceArtKind = "cleaning" | "construction" | "maintenance" | "real-estate";

type ServiceIllustrationProps = {
  kind: ServiceArtKind;
  className?: string;
};

// Open-ended spanner, drawn horizontally with its jaw at the origin and the handle
// running along +x. Placed and rotated with a transform in the maintenance scene.
const WRENCH =
  "M-8.16 -3.8H-1.5V3.8H-8.16A9 9 0 0 0 8.41 3.2H36A3.2 3.2 0 0 0 36 -3.2H8.41A9 9 0 0 0 -8.16 -3.8Z";
const WRENCH_PLACEMENT = "translate(104.22 80.65) rotate(40) scale(1.15)";

export function ServiceIllustration({ kind, className = "" }: ServiceIllustrationProps) {
  return (
    <svg
      className={"service-illustration service-illustration--" + kind + " " + className}
      viewBox="0 0 180 132"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="art-halo" cx="90" cy="68" r="52" />
      <path className="art-ground" d="M18 112H162" />

      {/* Cleaning: a fringed cotton mop beside a bucket of water */}
      {kind === "cleaning" && (
        <g className="art-object">
          <path className="art-structure" d="M32 76H84" />
          <path className="art-outline" d="M35 76L41 112H75L81 76" />
          <path className="art-detail" d="M38 76C38 54 78 54 78 76M39 88Q44 84 49 88T59 88T69 88T79 88" />
          <g className="art-mop">
            <path className="art-outline" d="M124 76L132 14" />
            <circle className="art-dot" cx="132" cy="14" r="2.5" />
            <path className="art-panel" d="M110 84C102 86 97 94 98 102V106a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0V102C151 94 146 86 138 84Z" />
            <path className="art-detail" d="M108.4 90V106M118.8 90V106M129.2 90V106M139.6 90V106" />
            <path className="art-accent art-draw" pathLength="1" d="M109 76H139V84H109ZM110 84C102 86 97 94 98 102V106a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0a5.2 5.2 0 0 0 10.4 0V102C151 94 146 86 138 84Z" />
          </g>
        </g>
      )}

      {/* Construction: a concrete frame going up, a crane landing a beam */}
      {kind === "construction" && (
        <g className="art-object">
          <path className="art-outline" d="M44 112V40M72 112V40M100 112V40M40 86H104M40 62H104" />
          <path className="art-outline" d="M118 112V24M126 112V24M40 16H150M40 24H150M118 16L122 6L126 16" />
          <path
            className="art-detail"
            d="M118 112L126 101L118 90L126 79L118 68L126 57L118 46L126 35L118 24M40 24L56 16L72 24L88 16L104 24L120 16"
          />
          <path className="art-panel" d="M138 24H150V36H138Z" />
          <path className="art-outline" d="M138 24H150V36H138Z" />
          <circle className="art-dot" cx="122" cy="6" r="2" />
          <g className="art-crane-hook">
            <path className="art-accent art-draw" pathLength="1" d="M86 24V31L79 40M86 31L93 40M76 40H96V44H76Z" />
          </g>
        </g>
      )}

      {/* Maintenance: a pipe flange with a spanner on one bolt */}
      {kind === "maintenance" && (
        <g className="art-object">
          {/* The flange rim has a deliberate gap where the wrench jaw sits. */}
          <path className="art-ring" d="M98.96 89.13A32 32 0 1 1 111 75.52" />
          <circle className="art-ring-inner" cx="82" cy="62" r="13" />
          <path className="art-detail" d="M81.8 87.2L77.3 88.9L73.6 85.8L74.4 81.1L78.9 79.4L82.6 82.5ZM64.5 72.8L60.0 74.4L56.3 71.3L57.2 66.6L61.7 65.0L65.4 68.1ZM68.4 50.6L63.9 52.3L60.3 49.2L61.1 44.5L65.6 42.8L69.3 45.9ZM89.6 42.9L85.1 44.6L81.4 41.5L82.2 36.8L86.7 35.1L90.4 38.2ZM106.8 57.4L102.3 59.0L98.6 55.9L99.5 51.2L104.0 49.6L107.7 52.7Z" />
          <path className="art-outline" d="M102.9 79.5L98.4 81.2L94.7 78.1L95.6 73.4L100.1 71.7L103.7 74.8Z" />
          <g transform={WRENCH_PLACEMENT}>
            <g className="art-wrench">
              <path className="art-panel" d={WRENCH} />
              <path className="art-accent art-draw" pathLength="1" d={WRENCH} />
            </g>
          </g>
        </g>
      )}

      {/* Real estate: a house with an agent's board on a post */}
      {kind === "real-estate" && (
        <g className="art-object">
          <path className="art-outline" d="M40 112V69M92 112V69" />
          <path className="art-structure" d="M32 76L66 46L100 76" />
          <path className="art-detail" d="M60 94H72V112H60ZM46 84H56V94H46ZM76 84H86V94H76Z" />
          <path className="art-outline" d="M156 112V54H122" />
          <g className="art-property-sign">
            <path className="art-detail" d="M126 54V62M146 54V62M127 70H145M127 76H138" />
            <path className="art-accent art-draw" pathLength="1" d="M122 62H150V86H122Z" />
          </g>
        </g>
      )}
    </svg>
  );
}

/*
 * Sector glyphs, 48 x 48, path-only so a single .sector-glyph path rule styles them.
 * Index: 0 hotel (service bell), 1 building (tower), 2 management (checklist), 3 projects (hard hat)
 */
export function SectorGlyph({ index }: { index: number }) {
  const glyphs: ReactNode[] = [
    <g key="hotel">
      <path d="M9 30A15 15 0 0 1 39 30M5 30H43V36H5Z" />
      <path className="sector-glyph-accent" d="M24 15V10M20 10H28" />
    </g>,
    <g key="building">
      <path d="M14 43V8H34V43M34 26H40V43M8 43H40M18 15H22M26 15H30M18 22H22M26 22H30M18 29H22M26 29H30" />
      <path className="sector-glyph-accent" d="M21 43V36H27V43" />
    </g>,
    <g key="management">
      <path d="M10 8H38V44H10ZM18 5H30V11H18ZM15 17H21V23H15ZM15 26H21V32H15ZM15 35H21V41H15ZM25 20H33M25 29H33M25 38H33" />
      <path className="sector-glyph-accent" d="M15.5 20L18 22.5L23.5 15.5" />
    </g>,
    <g key="projects">
      <path d="M9 32A15 19 0 0 1 39 32M5 32H43V37H5Z" />
      <path className="sector-glyph-accent" d="M20 13.7V32M28 13.7V32" />
    </g>,
  ];

  return (
    <svg className="sector-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {glyphs[index % glyphs.length]}
    </svg>
  );
}

/*
 * Section divider: a rule with a diamond datum in the centre. The viewBox stretches with the
 * container (preserveAspectRatio="none"), so strokes are non-scaling to keep line weight
 * constant at any width.
 */
export function BrandDivider({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <svg
      className={"brand-divider brand-divider--" + tone + " " + className}
      viewBox="0 0 960 36"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path vectorEffect="non-scaling-stroke" className="divider-rule" d="M8 18H438M522 18H952" />
      <path vectorEffect="non-scaling-stroke" className="divider-side" d="M438 13V23M522 13V23" />
      <path vectorEffect="non-scaling-stroke" className="divider-diamond" d="M480 4L494 18L480 32L466 18Z" />
      <path vectorEffect="non-scaling-stroke" className="divider-inner" d="M480 11L487 18L480 25L473 18Z" />
      <circle className="divider-dot" cx="480" cy="18" r="2" />
    </svg>
  );
}

/*
 * Corner brackets for a service card. Drawn in CSS pixels (no viewBox) so the arms stay a
 * fixed length whatever the card's aspect ratio; the right and bottom corners are anchored
 * with percentage-positioned nested viewports.
 */
export function ServiceCardFrame() {
  return (
    <svg className="service-card-frame" aria-hidden="true" focusable="false">
      <svg x="0" y="0" overflow="visible">
        <path pathLength="1" d="M1 17V1H17" />
      </svg>
      <svg x="100%" y="0" overflow="visible">
        <path pathLength="1" d="M-17 1H-1V17" />
      </svg>
      <svg x="100%" y="100%" overflow="visible">
        <path pathLength="1" d="M-1 -17V-1H-17" />
      </svg>
      <svg x="0" y="100%" overflow="visible">
        <path pathLength="1" d="M17 -1H1V-17" />
      </svg>
    </svg>
  );
}


/*
 * Repeating DMC diamond field. Its nested diamonds and central datum echo the
 * diamond divider mark; it is used as quiet architectural texture, not decoration
 * competing with page content.
 */
export function BrandPattern({ className = "" }: { className?: string }) {
  return (
    <svg
      className={"brand-pattern " + className}
      viewBox="0 0 360 220"
      preserveAspectRatio="xMidYMid slice"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <pattern id="dmc-brand-diamond-repeat" width="58" height="58" patternUnits="userSpaceOnUse">
          <path d="M29 5L53 29L29 53L5 29Z" fill="none" stroke="currentColor" strokeWidth=".9" />
          <path d="M29 17L41 29L29 41L17 29Z" fill="none" stroke="currentColor" strokeWidth=".65" />
          <path d="M29 0V5M29 53V58M0 29H5M53 29H58" fill="none" stroke="currentColor" strokeWidth=".7" />
          <circle cx="29" cy="29" r="1.6" fill="currentColor" />
        </pattern>
      </defs>
      <rect width="360" height="220" fill="url(#dmc-brand-diamond-repeat)" />
      <path className="brand-pattern-feature" d="M180 17L283 120L180 223L77 120Z" />
      <path className="brand-pattern-feature-inner" d="M180 57L243 120L180 183L117 120Z" />
      <circle className="brand-pattern-datum" cx="180" cy="120" r="3" />
    </svg>
  );
}

export function DetailBullet() {
  return (
    <svg className="detail-bullet" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 1L11 6L6 11L1 6Z" />
      <circle cx="6" cy="6" r="1.25" />
    </svg>
  );
}
