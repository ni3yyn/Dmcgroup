import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { getPublishedContent, type PublicContent } from "../../lib/publicContent";
import { SectionHeading } from "../common/SectionHeading";
import ContentCard from "../cards/ContentCard";
import { PublicUpdatesGrid } from "../common/PublicUpdatesGrid";
import { PublicUpdatesSkeleton } from "../common/PublicContentSkeletons";
import "./updates-section.css";

export function UpdatesSection() {
  const { lang } = useSiteLanguage();
  const [items, setItems] = useState<PublicContent[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getPublishedContent().then((published) => {
      if (active) setItems(published.slice(0, 3));
    }).catch(() => {
      if (active) setItems([]);
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, []);
  if (!loading && !items.length) return null;
  const t = content[lang].home;
  return <section className="section section-updates">
    <div className="container">
      <SectionHeading eyebrow={t.updatesEyebrow} title={t.updatesTitle} text={t.updatesText} />
      {loading
        ? <PublicUpdatesSkeleton lang={lang} count={3}/>
        : <PublicUpdatesGrid>{items.map((item) =>
          <ContentCard key={item.source + ":" + item.id} item={item} lang={lang}/>)}</PublicUpdatesGrid>}
      <div className="section-link-row">
        <Link className="text-link" to={localizedPath(lang, "/updates")}>{t.allUpdates}<span>↗</span></Link>
      </div>
    </div>
  </section>;
}
