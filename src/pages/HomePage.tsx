import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { logoSrc, heroArtworkSrc } from "../config/assets";
import { BrandAtmosphere } from "../components/brand/BrandAtmosphere";
import { BannerAtmosphere } from "../components/brand/BannerAtmosphere";
import { SectionHeading } from "../components/common/SectionHeading";
import { ClosingStrip } from "../components/sections/ClosingStrip";
import ServiceCard from "../components/cards/ServiceCard";
import { UpdatesSection } from "../components/sections/UpdatesSection";
import { getPublishedContent, type PublicContent } from "../lib/publicContent";

export default function HomePage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const [updates, setUpdates] = useState<PublicContent[]>([]);
  useEffect(() => {
    let active = true;
    getPublishedContent().then((items) => { if (active) setUpdates(items.slice(0, 3)); }).catch(() => { if (active) setUpdates([]); });
    return () => { active = false; };
  }, []);
  return <>
    <section className="hero">
      <BannerAtmosphere variant="home-hero" direction={lang === "ar" ? "rtl" : "ltr"} />
      <div className="container hero-inner">
        <div className="hero-copy">
          <h1><span className={lang === "ar" ? "hero-title-line hero-title-line-ar" : "hero-title-line"}>{t.home.titleA}</span><br /><em>{t.home.titleB}</em></h1>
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
    </section>

    <UpdatesSection items={updates} lang={lang}/>

    <section className="section section-services">
      <div className="container">
        <SectionHeading eyebrow={t.home.servicesEyebrow} title={t.home.servicesTitle} text={t.home.servicesText} />
      </div>
      <div className="service-cards">
        {t.services.map((service, index) => (
          <ServiceCard key={service.id} service={service} ctaLabel={t.common.viewDetails} seed={index + 1} />
        ))}
      </div>
      <div className="container">
        <div className="section-link-row"><Link className="text-link" to={localizedPath(lang, "/services")}>{t.common.allServices}<span>↗</span></Link></div>
      </div>
    </section>

    <section className="section section-sectors"><div className="container">
      <SectionHeading eyebrow={t.home.sectorsEyebrow} title={t.home.sectorsTitle} text={t.home.sectorsText} />
      <div className="sector-grid">
        {t.sectors.map((sector, i) => <div className="sector-item" key={sector.title}>
          <BrandAtmosphere tone="light" />
          <span className="sector-index">0{i + 1}</span><div className="sector-copy"><h3>{sector.title}</h3><p>{sector.text}</p></div>
        </div>)}
      </div>
    </div></section>

    <section className="section section-about"><div className="container about-panel">
      <div className="about-emblem"><img src={logoSrc} alt="DMC Group" loading="lazy" decoding="async" /><i /></div>
      <div className="about-copy"><h2>{t.home.aboutTitle}</h2><p>{t.home.aboutText}</p>
        <Link className="text-link" to={localizedPath(lang, "/about")}>{t.home.aboutLink}<span>↗</span></Link>
      </div>
    </div></section>

    <ClosingStrip title={t.home.closingTitle} text={t.home.closingText} />
  </>;
}
