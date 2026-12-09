import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { content } from "../content";
import { useSiteLanguage, localizedPath } from "../contexts/LanguageContext";
import { type ContentBlock, type SiteContent } from "../lib/contentModel";
import { usePrerenderedContent } from "../lib/PrerenderedContent";
import { BannerAtmosphere } from "../components/brand/BannerAtmosphere";
import { getPublishedContentBySlug } from "../lib/publicContent";
import { applyContentSEO, applyContentUnavailableSEO } from "../seo";
function formatDate(value: string, lang: "ar" | "fr") {
  if (!value) return "";
  const date = new Date(value + (value.length === 10 ? "T12:00:00" : ""));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ" : "fr-FR", { dateStyle: "long" }).format(date);
}
function ArticleBlock({ block, lang }: { block: ContentBlock; lang: "ar" | "fr" }) {
  const text = lang === "ar" ? block.textAr || block.textFr || "" : block.textFr || block.textAr || "";
  if (block.type === "divider") return <hr className="public-article-divider"/>;
  if (block.type === "heading") return text ? <h2 className="public-article-heading">{text}</h2> : null;
  if (block.type === "quote") return text ? <blockquote className="public-article-quote">{text}</blockquote> : null;
  if (block.type === "callout") return text ? <aside className="public-article-callout">{text}</aside> : null;
  if (block.type === "image") {
    const alt = lang === "ar" ? block.imageAltAr || block.imageAltFr || "" : block.imageAltFr || block.imageAltAr || "";
    const caption = lang === "ar" ? block.captionAr || block.captionFr || "" : block.captionFr || block.captionAr || "";
    return block.imageUrl ? <figure className="public-article-figure"><img src={block.imageUrl} alt={alt} loading="lazy" decoding="async"/>{caption && <figcaption>{caption}</figcaption>}</figure> : null;
  }
  if (block.type === "list") {
    const lines = lang === "ar" ? (block.itemsAr?.length ? block.itemsAr : block.itemsFr || []) : (block.itemsFr?.length ? block.itemsFr : block.itemsAr || []);
    return lines.length ? <ul className="public-article-list">{lines.filter(Boolean).map((line, index) => <li key={block.id + "-" + index}>{line}</li>)}</ul> : null;
  }
  return text ? <p className="public-article-paragraph">{text}</p> : null;
}
export default function ContentArticlePage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { lang } = useSiteLanguage();
  const labels = content[lang];
  const prerenderedItem = usePrerenderedContent(slug);
  const [item, setItem] = useState<SiteContent | null>(prerenderedItem);
  const [loading, setLoading] = useState(!prerenderedItem);
  useEffect(() => {
    let active = true;
    if (prerenderedItem) {
      setItem(prerenderedItem);
      setLoading(false);
    } else {
      setItem(null);
      setLoading(true);
    }

    // Revalidate the static snapshot against Firestore so CMS edits and archives
    // appear without requiring a new website deployment.
    getPublishedContentBySlug(slug)
      .then((result) => { if (active) setItem(result); })
      .catch(() => {
        // Keep generated content usable if the CMS is temporarily unavailable.
        if (active && !prerenderedItem) setItem(null);
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [slug, prerenderedItem]);
  useEffect(() => {
    if (item) applyContentSEO(item, lang);
    else if (!loading) applyContentUnavailableSEO(lang);
  }, [item, lang, loading]);
  if (loading) return <section className="section"><div className="container public-content-loading" aria-live="polite">{lang === "ar" ? "جارٍ تحميل المحتوى..." : "Chargement du contenu..."}</div></section>;
  if (!item) return <section className="section"><div className="container empty-projects">
    <h1>{lang === "ar" ? "هذا المحتوى غير متاح" : "Ce contenu n'est pas disponible"}</h1>
    <p>{lang === "ar" ? "قد يكون المحتوى مسودة أو أُزيل من النشر." : "Ce contenu est peut-être en brouillon ou n'est plus publié."}</p>
    <Link className="text-link" to={localizedPath(lang, "/updates")}>{lang === "ar" ? "العودة إلى المستجدات" : "Retour aux actualités"} ↗</Link>
  </div></section>;
  const title = lang === "ar" ? item.titleAr || item.titleFr : item.titleFr || item.titleAr;
  const subtitle = lang === "ar" ? item.subtitleAr || item.subtitleFr : item.subtitleFr || item.subtitleAr;
  const summary = lang === "ar" ? item.summaryAr || item.summaryFr : item.summaryFr || item.summaryAr;
  const author = lang === "ar" ? item.authorAr || item.authorFr : item.authorFr || item.authorAr;
  const showImage = item.showCoverImage && item.coverImageUrl;
  const immersive = item.heroLayout === "immersive" && Boolean(showImage);
  return <article className={"public-article public-article--" + item.heroLayout}>
    <header className={"public-article-hero" + (immersive ? " public-article-hero--immersive" : " dmc-article-banner")}>
      <BannerAtmosphere direction={lang === "ar" ? "rtl" : "ltr"} />
      <div className="container public-article-hero-inner">
        <h1>{title}</h1>
        {subtitle && <p className="public-article-subtitle">{subtitle}</p>}
        {summary && <p className="public-article-summary">{summary}</p>}
        {(item.category || (item.showPublishedDate && item.publishedAt)) && <p className="public-article-meta">
          {item.category && <span>{item.category}</span>}
          {item.category && item.showPublishedDate && item.publishedAt && <span aria-hidden="true">·</span>}
          {item.showPublishedDate && item.publishedAt && <time dateTime={item.publishedAt}>{formatDate(item.publishedAt, lang)}</time>}
        </p>}
        {item.showAuthor && author && <p className="public-article-author">{lang === "ar" ? "بقلم " : "Par "}<strong>{author}</strong></p>}
        {item.contentType === "job" && item.expiresAt && <p className="public-article-author">{lang === "ar" ? "آخر أجل للتقديم: " : "Date limite : "}<strong>{formatDate(item.expiresAt, lang)}</strong></p>}
      </div>
      {showImage && <div className={"public-article-cover" + (immersive ? " is-immersive" : "")}>
        <img src={item.coverImageUrl} alt={(lang === "ar" ? item.coverImageAltAr || item.coverImageAltFr : item.coverImageAltFr || item.coverImageAltAr) || title} fetchPriority="high"/>
      </div>}
      {!immersive && <div className="dmc-banner-rule" aria-hidden="true" />}
    </header>
    <div className={"container public-article-body public-article-content--" + item.contentWidth}>
      {item.blocks.map((block) => <ArticleBlock key={block.id} block={block} lang={lang}/>)}
      {item.tags.length > 0 && <div className="public-article-tags">{item.tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
      <div className="public-article-end">
        <Link className="text-link" to={localizedPath(lang, "/updates")}>{lang === "ar" ? "كل المستجدات" : "Toutes les actualités"} <span>↗</span></Link>
        <Link className="button button-gold" to={localizedPath(lang, "/contact")}>{labels.common.quote}<span>↗</span></Link>
      </div>
    </div>
  </article>;
}
