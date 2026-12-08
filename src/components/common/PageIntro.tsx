import { BrandDivider } from "../brand/BrandGraphics";
import { BrandAtmosphere } from "../brand/BrandAtmosphere";

export function PageIntro({ title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <section className="page-intro">
      <BrandAtmosphere tone="light" placement="page-hero-grid" />
      <div className="container page-intro-inner">
        <div className="page-intro-copy">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
      </div>
      <BrandDivider className="intro-divider" />
    </section>
  );
}
