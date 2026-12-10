import { BannerAtmosphere } from "../brand/BannerAtmosphere";

type Language = "ar" | "fr";

function SkeletonLine({ className = "" }: { className?: string }) {
  return <span className={"public-skeleton " + className} aria-hidden="true"/>;
}

export function PublicGallerySkeleton({ lang }: { lang: Language }) {
  return <div className="gallery-grid public-gallery-skeleton-grid" role="status"
    aria-label={lang === "ar" ? "جارٍ تحميل معرض الصور" : "Chargement de la galerie"} aria-busy="true">
    {Array.from({ length: 6 }, (_, index) => <figure className="photo-slot public-gallery-skeleton-card" key={index} aria-hidden="true">
      <div className="photo-slot-art public-gallery-skeleton-art">
        <SkeletonLine className="public-skeleton--gallery-mark"/>
      </div>
      <figcaption>
        <SkeletonLine className="public-skeleton--line public-skeleton--short"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--medium"/>
      </figcaption>
    </figure>)}
  </div>;
}

export function PublicUpdatesSkeleton({ lang, count = 6 }: { lang: Language; count?: number }) {
  return <div className="public-update-grid public-update-grid--listing public-updates-skeleton-grid" role="status"
    aria-label={lang === "ar" ? "جارٍ تحميل المستجدات" : "Chargement des actualités"} aria-busy="true">
    {Array.from({ length: count }, (_, index) => <article className="public-update-card public-update-skeleton-card" key={index} aria-hidden="true">
      <div className="public-update-image public-update-skeleton-image">
        <SkeletonLine className="public-skeleton--fill"/>
      </div>
      <div className="public-update-copy public-update-skeleton-copy">
        <div className="public-update-meta">
          <SkeletonLine className="public-skeleton--line public-skeleton--short"/>
          <SkeletonLine className="public-skeleton--line public-skeleton--date"/>
        </div>
        <SkeletonLine className="public-skeleton--line public-skeleton--title"/>
        <div className="public-update-skeleton-summary">
          <SkeletonLine className="public-skeleton--line public-skeleton--wide"/>
          <SkeletonLine className="public-skeleton--line public-skeleton--wide-alt"/>
        </div>
        <div className="public-update-tags">
          <SkeletonLine className="public-skeleton--tag"/>
          <SkeletonLine className="public-skeleton--tag"/>
        </div>
        <div className="public-update-read">
          <SkeletonLine className="public-skeleton--line public-skeleton--short"/>
        </div>
      </div>
    </article>)}
  </div>;
}

export function PublicArticleSkeleton({ lang }: { lang: Language }) {
  return <article className="public-article public-article--editorial public-article-skeleton" role="status"
    aria-label={lang === "ar" ? "جارٍ تحميل المقال" : "Chargement de l’article"} aria-busy="true">
    <header className="public-article-hero dmc-article-banner">
      <BannerAtmosphere direction={lang === "ar" ? "rtl" : "ltr"}/>
      <div className="container public-article-hero-inner public-article-skeleton-heading">
        <SkeletonLine className="public-skeleton--line public-skeleton--article-title"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--article-title-short"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--article-subtitle"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--article-meta"/>
      </div>
      <div className="public-article-cover public-article-skeleton-cover">
        <SkeletonLine className="public-skeleton--fill"/>
      </div>
      <div className="dmc-banner-rule" aria-hidden="true"/>
    </header>
    <div className="container public-article-body public-article-content--standard public-article-skeleton-body" aria-hidden="true">
      <SkeletonLine className="public-skeleton--line public-skeleton--paragraph-heading"/>
      {Array.from({ length: 4 }, (_, index) => <div className="public-article-skeleton-paragraph" key={index}>
        <SkeletonLine className="public-skeleton--line public-skeleton--paragraph-line"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--paragraph-line"/>
        <SkeletonLine className="public-skeleton--line public-skeleton--paragraph-line-short"/>
      </div>)}
    </div>
  </article>;
}
