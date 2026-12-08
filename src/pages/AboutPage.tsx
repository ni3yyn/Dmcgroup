import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import separatorMark from "../assets/dmc-separator-mark.svg";
import { PageIntro } from "../components/common/PageIntro";
import { ContactStrip } from "../components/sections/ContactStrip";

export default function AboutPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.about;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container about-detail-grid">
      <div className="about-detail-mark"><img src={separatorMark} alt="DMC Group" loading="lazy" decoding="async" /><div className="mark-line" /></div>
      <div className="about-detail-copy"><h2>{page.sectionText}</h2>
        <div className="principle-grid">
          {t.principles.map((item, i) => <div className="principle" key={item.title}>
            <span>0{i + 1}</span><h3>{item.title}</h3><p>{item.text}</p>
          </div>)}
        </div>
      </div>
    </div></section>
    <ContactStrip />
  </>;
}
