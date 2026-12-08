import { BannerAtmosphere } from "../brand/BannerAtmosphere";

export function PageIntro({ title, text }: { eyebrow?: string; title: string; text: string }) {
  return (
    <section className="page-intro dmc-page-banner">
      <BannerAtmosphere />
      <div className="container page-intro-inner">
        <div className="page-intro-copy">
          <h1>{title}</h1>
          <p>{text}</p>
        </div>
      </div>
      <div className="dmc-banner-rule" aria-hidden="true" />
    </section>
  );
}
