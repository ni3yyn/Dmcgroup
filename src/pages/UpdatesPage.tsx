import { useEffect, useState } from "react";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import ContentCard from "../components/cards/ContentCard";
import { PublicUpdatesGrid } from "../components/common/PublicUpdatesGrid";
import { getPublishedContent, type PublicContent } from "../lib/publicContent";
import { PublicUpdatesSkeleton } from "../components/common/PublicContentSkeletons";
export default function UpdatesPage() {
  const { lang } = useSiteLanguage();
  const page = content[lang].pages.updates;
  const [items, setItems] = useState<PublicContent[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    getPublishedContent().then((result) => { if (active) setItems(result); })
      .catch(() => { if (active) setItems([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro}/>
    <section className="section public-updates-section"><div className="container">
      {loading ? <PublicUpdatesSkeleton lang={lang}/> :
        items.length ? <PublicUpdatesGrid className="public-update-grid--listing">{items.map((item) =>
          <ContentCard key={item.source + ":" + item.id} item={item} lang={lang}/>)}</PublicUpdatesGrid> :
        <div className="empty-projects"><div className="empty-projects-mark"><span>DMC</span><i/></div>
          <h2>{lang === "ar" ? "لا توجد مستجدات منشورة حالياً" : "Aucune actualité publiée pour le moment"}</h2>
          <p>{lang === "ar" ? "ستظهر هنا أخبار الشركة ومشاريعها وإعلاناتها وفرص العمل بعد اعتماد نشرها." : "Les actualités, projets, annonces et offres d'emploi apparaîtront ici après validation."}</p>
        </div>}
    </div></section>
  </>;
}
