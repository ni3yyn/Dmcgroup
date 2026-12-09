import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { content } from "../content";
import { useSiteLanguage, localizedPath } from "../contexts/LanguageContext";
import type { SiteContent } from "../lib/contentModel";
import { usePrerenderedContent } from "../lib/PrerenderedContent";
import { getPublishedContentBySlug } from "../lib/publicContent";
import { applyContentSEO, applyContentUnavailableSEO } from "../seo";
import { ContentArticleView } from "../components/common/ContentArticleView";

export default function ContentArticlePage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const { lang } = useSiteLanguage();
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

  return <ContentArticleView item={item} lang={lang} quoteLabel={content[lang].common.quote}/>;
}
