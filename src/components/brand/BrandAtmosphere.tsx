export type BrandAtmosphereTone = "light" | "dark";
export type BrandAtmospherePlacement = "card" | "hero" | "page-hero-grid";

type BrandAtmosphereProps = {
  tone?: BrandAtmosphereTone;
  placement?: BrandAtmospherePlacement;
};

/*
 * DMC ATMOSPHERE
 * One undistorted instance of the selected four-column mark.
 * Card and hero placement, sizing, crop and fade are controlled in brand-layout.css.
 */
export function BrandAtmosphere({
  tone = "light",
  placement = "card",
}: BrandAtmosphereProps) {
  return (
    <span
      className={"dmc-brand-atmosphere dmc-brand-atmosphere--" + tone + " dmc-brand-atmosphere--" + placement}
      aria-hidden="true"
    >
      {placement !== "page-hero-grid" && (
        <svg
          viewBox="0 0 100 85"
          preserveAspectRatio="xMidYMid meet"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path className="atmosphere-navy" d="M0 52.25L23 35V85H0ZM29 18L53 0V85H29Z" />
          <path className="atmosphere-gold" d="M59 17L79 32V85H59ZM85 49L100 60.25V85H85Z" />
        </svg>
      )}
    </span>
  );
}
