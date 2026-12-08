import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath } from "../../contexts/LanguageContext";
import type { PublicContent } from "../../lib/publicContent";
import { SectionHeading } from "../common/SectionHeading";
import ContentCard from "../cards/ContentCard";
export function UpdatesSection({ items, lang }: { items: PublicContent[]; lang: "ar" | "fr" }) {
  if (!items.length) return null;
  const t = content[lang].home;
  return <section className="section section-updates"><div className="container">
    <SectionHeading eyebrow={t.updatesEyebrow} title={t.updatesTitle} text={t.updatesText}/>
    <div className="public-update-grid">{items.slice(0, 3).map((item) =>
      <ContentCard key={item.source + ":" + item.id} item={item} lang={lang}/>)}</div>
    <div className="section-link-row"><Link className="text-link" to={localizedPath(lang, "/updates")}>{t.allUpdates}<span>↗</span></Link></div>
  </div></section>;
}
