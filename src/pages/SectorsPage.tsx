import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import { ContactStrip } from "../components/sections/ContactStrip";
import { SectorGlyph } from "../components/brand/BrandGraphics";
import { BrandAtmosphere } from "../components/brand/BrandAtmosphere";

export default function SectorsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.sectors;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container sector-grid sector-grid-large">
      {t.sectors.map((sector, i) => <article className="sector-item" key={sector.title}>
        <BrandAtmosphere tone="light" />
        <span className="sector-index">0{i + 1}</span><SectorGlyph index={i} /><div className="sector-copy"><h2>{sector.title}</h2><p>{sector.text}</p></div>
      </article>)}
    </div></section>
    <ContactStrip />
  </>;
}
