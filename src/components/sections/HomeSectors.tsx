import { content } from "../../content";
import { useSiteLanguage } from "../../contexts/LanguageContext";
import { BrandAtmosphere } from "../brand/BrandAtmosphere";
import { SectionHeading } from "../common/SectionHeading";
import "./home-sectors.css";

export default function HomeSectors() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <section className="section section-sectors">
    <div className="container">
      <SectionHeading eyebrow={t.home.sectorsEyebrow} title={t.home.sectorsTitle} text={t.home.sectorsText} />
      <div className="sector-grid">
        {t.sectors.map((sector, index) => <article className="sector-item" key={sector.title}>
          <BrandAtmosphere tone="light" />
          <span className="sector-index">0{index + 1}</span>
          <div className="sector-copy"><h3>{sector.title}</h3><p>{sector.text}</p></div>
        </article>)}
      </div>
    </div>
  </section>;
}
