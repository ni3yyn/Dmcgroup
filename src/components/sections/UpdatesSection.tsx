import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { getPublishedContent, type PublicContent } from "../../lib/publicContent";
import { SectionHeading } from "../common/SectionHeading";
import ContentCard from "../cards/ContentCard";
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
      <div
        className={"public-update-grid" + (loading ? " public-update-grid--loading" : "")}
        aria-busy={loading}
        role={loading ? "status" : undefined}
        aria-label={loading ? (lang === "ar" ? "جارٍ تحميل آخر المستجدات" : "Chargement des actualités") : undefined}
      >
        {loading
          ? Array.from({ length: 3 }, (_, index) => (
            <article className="public-update-card public-update-skeleton" key={"update-skeleton-" + index} aria-hidden="true">
              <div className="public-update-skeleton-media" />
              <div className="public-update-copy public-update-skeleton-copy">
                <div className="public-update-skeleton-meta"><i /><i /></div>
                <div className="public-update-skeleton-title"><i /><i /></div>
                <div className="public-update-skeleton-summary"><i /><i /><i /></div>
                <div className="public-update-skeleton-link"><i /></div>
              </div>
            </article>
          ))
          : items.map((item) => <ContentCard key={item.source + ":" + item.id} item={item} lang={lang} />)}
      </div>
      <div className="section-link-row">
        <Link className="text-link" to={localizedPath(lang, "/updates")}>{t.allUpdates}<span>↗</span></Link>
      </div>
    </div>
  </section>;
}
