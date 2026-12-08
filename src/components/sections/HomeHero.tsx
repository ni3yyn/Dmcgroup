import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { heroArtworkSrc } from "../../config/assets";
import { BannerAtmosphere } from "../brand/BannerAtmosphere";
import "./home-hero.css";

export default function HomeHero() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <section className="hero">
    <BannerAtmosphere variant="home-hero" direction={lang === "ar" ? "rtl" : "ltr"} />
    <div className="container hero-inner">
      <div className="hero-copy">
        <h1 className={lang === "fr" ? "hero-title-fr" : undefined}><span className={lang === "ar" ? "hero-title-line hero-title-line-ar" : "hero-title-line"}>{t.home.titleA}</span><br /><em>{t.home.titleB}</em></h1>
        <p className="hero-description">{t.home.description}</p>
        <div className="hero-actions">
          <Link className="button button-gold" to={localizedPath(lang, "/contact")}>{t.common.quote}<span>↗</span></Link>
          <Link className="text-link text-link-light" to={localizedPath(lang, "/services")}>{t.common.discover}<span>↗</span></Link>
        </div>
        <p className="hero-note"><span className="note-line" />{t.home.trust}</p>
      </div>
      <div className="hero-visual" role="img" aria-label={lang === "ar" ? "رسم معماري لمبنى مجموعة DMC" : "Illustration architecturale DMC Group"}>
        <img className="hero-artwork" src={heroArtworkSrc} alt="" draggable={false} fetchPriority="high" decoding="async" />
        <div className="visual-caption"><span>01 / 04</span><span>{lang === "ar" ? "عناية · جودة · التزام" : "SOIN · QUALITÉ · ENGAGEMENT"}</span></div>
      </div>
    </div>
    <div className="hero-bottom-rule" />
  </section>;
}
