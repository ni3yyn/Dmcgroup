import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import { ContactStrip } from "../components/sections/ContactStrip";
import { BannerAtmosphere } from "../components/brand/BannerAtmosphere";
import "../components/sections/home-sectors.css";

export default function SectorsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.sectors;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container sector-grid sector-grid-large">
      {t.sectors.map((sector, i) => <article className="sector-item" key={sector.title}>
        <BannerAtmosphere variant="card" />
        <span className="sector-index">0{i + 1}</span><div className="sector-copy"><h2>{sector.title}</h2><p>{sector.text}</p></div>
      </article>)}
    </div></section>
    <ContactStrip />
  </>;
}
