import { Link } from "react-router-dom";
import { CONTENT_TYPE_LABELS, type SiteContent } from "../../lib/contentModel";
import { localizedPath } from "../../contexts/LanguageContext";
type Props = { item: SiteContent; lang: "ar" | "fr" };
function publishedDate(value: string, lang: "ar" | "fr") {
  if (!value) return "";
  const date = new Date(value + (value.length === 10 ? "T12:00:00" : ""));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ" : "fr-FR", { dateStyle: "medium" }).format(date);
}
export default function ContentCard({ item, lang }: Props) {
  const title = lang === "ar" ? item.titleAr || item.titleFr : item.titleFr || item.titleAr;
  const summary = lang === "ar" ? item.summaryAr || item.summaryFr : item.summaryFr || item.summaryAr;
  const coverAlt = lang === "ar" ? item.coverImageAltAr || item.coverImageAltFr : item.coverImageAltFr || item.coverImageAltAr;
  const labels = CONTENT_TYPE_LABELS[item.contentType];
  return <article className="public-update-card">
    <Link className="public-update-card-link" to={localizedPath(lang, "/updates/" + encodeURIComponent(item.slug))} aria-label={title}>
      {item.coverImageUrl && item.showCoverImage && <div className="public-update-image"><img src={item.coverImageUrl} alt={coverAlt || title} loading="lazy" decoding="async"/></div>}
      <div className="public-update-copy">
        <div className="public-update-meta"><span className="public-update-type">{labels[lang]}</span>
          {item.publishedAt ? <time dateTime={item.publishedAt}>{publishedDate(item.publishedAt, lang)}</time> : <span className="public-update-date-placeholder" aria-hidden="true"/>}
        </div>
        <h3 className="public-update-title-marquee" dir={lang === "ar" ? "rtl" : "ltr"} aria-label={title}>
          <span className="public-update-title-track" aria-hidden="true"><span>{title}</span><span>{title}</span></span>
        </h3>
        {summary && <p>{summary}</p>}
        {item.tags.length > 0 && <div className="public-update-tags">{item.tags.slice(0, 3).map((tag) => <span key={tag}>{tag}</span>)}</div>}
        <span className="public-update-read">{lang === "ar" ? "اقرأ التفاصيل" : "Lire la suite"} <i aria-hidden="true">↗</i></span>
      </div>
    </Link>
  </article>;
}
