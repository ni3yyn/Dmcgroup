import type { ReactNode } from "react";

export type ServiceArtKind = "cleaning" | "construction" | "maintenance" | "real-estate";

type ServiceIllustrationProps = {
  kind: ServiceArtKind;
  className?: string;
};

export function ServiceIllustration({ kind, className = "" }: ServiceIllustrationProps) {
  return (
    <svg
      className={`service-illustration service-illustration--${kind} ${className}`}
      viewBox="0 0 180 132"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="art-halo" cx="90" cy="68" r="52" />
      <path className="art-ground" d="M18 112H162" />
      {kind === "cleaning" && (
        <g className="art-object">
          <path className="art-outline" d="M43 105V48L90 27L137 48V105" />
          <path className="art-structure" d="M43 48L90 27L137 48" />
          <rect className="art-panel" x="58" y="59" width="24" height="29" />
          <rect className="art-panel" x="98" y="59" width="24" height="29" />
          <path className="art-detail" d="M70 59V88M110 59V88M58 74H82M98 74H122M50 105H130" />
          <path className="art-accent art-draw" pathLength="1" d="M31 36V22M24 29H38M31 22L27 26M31 22L35 26" />
          <path className="art-accent art-draw" pathLength="1" d="M145 62V50M139 56H151M145 50L142 53M145 50L148 53" />
          <path className="art-detail" d="M145 91l-8 14m8-14 8 14" />
          <circle className="art-dot" cx="31" cy="47" r="2.5" />
        </g>
      )}
      {kind === "construction" && (
        <g className="art-object">
          <path className="art-outline" d="M55 105V45L101 25L145 45V105" />
          <path className="art-structure" d="M55 45L101 25L145 45" />
          <path className="art-detail" d="M55 105H145M75 105V72H97V105M113 60H132V80H113" />
          <path className="art-detail art-scaffold" d="M35 112V41M35 56H61M35 81H61M35 106H61M48 41V112M35 56L48 41M35 81L48 56M35 106L48 81" />
          <path className="art-accent art-draw" pathLength="1" d="M123 27L151 13L157 23L129 39Z" />
          <path className="art-accent art-draw" pathLength="1" d="M151 13L161 8M157 23L166 18" />
          <circle className="art-dot" cx="101" cy="25" r="3" />
        </g>
      )}
      {kind === "maintenance" && (
        <g className="art-object">
          <path className="art-outline" d="M40 105V63L58 54M40 105H140V63" />
          <path className="art-detail" d="M52 105V84H67V105M111 105V84H126V105" />
          <circle className="art-ring" cx="91" cy="65" r="29" />
          <circle className="art-ring-inner" cx="91" cy="65" r="17" />
          <path className="art-accent art-draw" pathLength="1" d="M94 48L81 68H91L86 83L103 61H93Z" />
          <path className="art-detail" d="M91 30V36M91 94V100M56 65H62M120 65H126M66 40L71 45M112 85L117 90M116 40L111 45M71 85L66 90" />
          <path className="art-outline" d="M40 63L58 54L67 58" />
          <circle className="art-dot" cx="91" cy="65" r="2.5" />
        </g>
      )}
      {kind === "real-estate" && (
        <g className="art-object">
          <path className="art-outline" d="M25 105V65H60V105M60 105V45H99V105M99 105V58H139V105" />
          <path className="art-structure" d="M25 65L42 51L60 65M60 45L80 30L99 45M99 58L119 43L139 58" />
          <path className="art-detail" d="M35 76H49V88H35ZM70 57H89V69H70ZM70 78H89V90H70ZM110 70H128V84H110ZM25 105H139" />
          <path className="art-accent art-draw" pathLength="1" d="M119 10C108 10 100 18 100 28C100 43 119 57 119 57C119 57 138 43 138 28C138 18 130 10 119 10Z" />
          <circle className="art-accent-fill" cx="119" cy="28" r="5" />
          <path className="art-detail" d="M18 112H162" />
        </g>
      )}
    </svg>
  );
}

export function SectorGlyph({ index }: { index: number }) {
  const glyphs: ReactNode[] = [
    <g key="hotel">
      <path d="M10 41V12H38V41M6 41H42M15 18H20V24H15ZM28 18H33V24H28ZM15 29H20V35H15ZM28 29H33V35H28Z" />
      <path className="sector-glyph-accent" d="M7 12L24 5L41 12" />
    </g>,
    <g key="building">
      <path d="M10 42V8H38V42M6 42H42M16 14H21V20H16ZM27 14H32V20H27ZM16 25H21V31H16ZM27 25H32V31H27Z" />
      <path className="sector-glyph-accent" d="M22 42V34H27V42" />
    </g>,
    <g key="management">
      <path d="M9 12H29L38 21V42H9Z M29 12V21H38M15 27H31M15 33H27" />
      <path className="sector-glyph-accent" d="M29 31L34 36L43 26" />
    </g>,
    <g key="projects">
      <path d="M7 42V20H21V42M21 42V11H38V42M4 42H43M26 18H33M26 25H33M26 32H33" />
      <path className="sector-glyph-accent" d="M8 15L21 8L38 15M30 4V11M26 4H34" />
    </g>,
  ];

  return (
    <svg className="sector-glyph" viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {glyphs[index % glyphs.length]}
    </svg>
  );
}

export function BrandDivider({ tone = "light", className = "" }: { tone?: "light" | "dark"; className?: string }) {
  return (
    <svg
      className={`brand-divider brand-divider--${tone} ${className}`}
      viewBox="0 0 960 36"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <path className="divider-rule" d="M8 18H438M522 18H952" />
      <path className="divider-side" d="M438 13V23M522 13V23" />
      <path className="divider-diamond" d="M480 4L494 18L480 32L466 18Z" />
      <path className="divider-inner" d="M480 11L487 18L480 25L473 18Z" />
      <circle className="divider-dot" cx="480" cy="18" r="2" />
    </svg>
  );
}

export function ServiceCardFrame() {
  return (
    <svg className="service-card-frame" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
      <path pathLength="1" d="M2 18V2H18" />
      <path pathLength="1" d="M82 2H98V18" />
      <path pathLength="1" d="M98 82V98H82" />
      <path pathLength="1" d="M18 98H2V82" />
    </svg>
  );
}

export function DetailBullet() {
  return (
    <svg className="detail-bullet" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
      <path d="M6 1.2L10.8 6L6 10.8L1.2 6Z" />
      <circle cx="6" cy="6" r="1.1" />
    </svg>
  );
}
