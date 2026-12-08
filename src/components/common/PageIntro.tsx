import { BannerAtmosphere } from "../brand/BannerAtmosphere";
import { useSiteLanguage } from "../../contexts/LanguageContext";

export function PageIntro({ title, text }: { eyebrow?: string; title: string; text: string }) {
  const { lang } = useSiteLanguage();
  return (
    <section className="page-intro dmc-page-banner">
      <BannerAtmosphere direction={lang === "ar" ? "rtl" : "ltr"} />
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
