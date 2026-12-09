import { Link } from "react-router-dom";
import { localizedPath } from "../../contexts/LanguageContext";
import type { ContentBlock, SiteContent } from "../../lib/contentModel";
import { BannerAtmosphere } from "../brand/BannerAtmosphere";

type ArticleLanguage = "ar" | "fr";

type Props = {
  item: SiteContent;
  lang: ArticleLanguage;
  quoteLabel: string;
  preview?: boolean;
};

function formatDate(value: string, lang: ArticleLanguage) {
  if (!value) return "";
  const date = new Date(value + (value.length === 10 ? "T12:00:00" : ""));
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(lang === "ar" ? "ar-DZ" : "fr-FR", { dateStyle: "long" }).format(date);
}

function ArticleBlock({ block, lang }: { block: ContentBlock; lang: ArticleLanguage }) {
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

/**
 * The canonical article presentation shared by the public route and the CMS
 * live preview. Keep layout, typography, metadata and block rendering here.
 */
export function ContentArticleView({ item, lang, quoteLabel, preview = false }: Props) {
  const title = lang === "ar" ? item.titleAr || item.titleFr : item.titleFr || item.titleAr;
  const subtitle = lang === "ar" ? item.subtitleAr || item.subtitleFr : item.subtitleFr || item.subtitleAr;
  const summary = lang === "ar" ? item.summaryAr || item.summaryFr : item.summaryFr || item.summaryAr;
  const author = lang === "ar" ? item.authorAr || item.authorFr : item.authorFr || item.authorAr;
  const showImage = item.showCoverImage && Boolean(item.coverImageUrl);
  const immersive = item.heroLayout === "immersive" && Boolean(showImage);
  const blocks = Array.isArray(item.blocks) ? item.blocks : [];
  const tags = Array.isArray(item.tags) ? item.tags : [];

  return <article className={"public-article public-article--" + item.heroLayout} dir={lang === "ar" ? "rtl" : "ltr"}>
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
      {blocks.map((block) => <ArticleBlock key={block.id} block={block} lang={lang}/>)}
      {tags.length > 0 && <div className="public-article-tags">{tags.map((tag) => <span key={tag}>{tag}</span>)}</div>}
      <div className="public-article-end">
        {preview
          ? <span className="text-link">{lang === "ar" ? "كل المستجدات" : "Toutes les actualités"} <span>↗</span></span>
          : <Link className="text-link" to={localizedPath(lang, "/updates")}>{lang === "ar" ? "كل المستجدات" : "Toutes les actualités"} <span>↗</span></Link>}
        {preview
          ? <span className="button button-gold">{quoteLabel}<span>↗</span></span>
          : <Link className="button button-gold" to={localizedPath(lang, "/contact")}>{quoteLabel}<span>↗</span></Link>}
      </div>
    </div>
  </article>;
}
