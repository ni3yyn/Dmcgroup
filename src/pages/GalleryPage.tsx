import { useEffect, useState } from "react";
import { content, gallerySlots } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import PhotoSlot from "../components/common/PhotoSlot";
import { getPublishedMedia, type PublicMedia } from "../lib/publicContent";
import { PublicGallerySkeleton } from "../components/common/PublicContentSkeletons";
import { PublicUpdatesGrid } from "../components/common/PublicUpdatesGrid";
import { PublicMarqueeText } from "../components/common/PublicMarqueeText";

export default function GalleryPage() {
  const { lang } = useSiteLanguage();
  const page = content[lang].pages.gallery;
  const [media, setMedia] = useState<PublicMedia[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublishedMedia().then((result) => { if (active) setMedia(result); })
      .catch(() => { if (active) setMedia([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const galleryText = lang === "ar"
    ? "تُعرض هنا الصور التي اعتمدتها الإدارة للنشر."
    : "Cette galerie présente les images validées par l'équipe.";

  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section gallery-section"><div className="container">
      <div className="gallery-intro-row"><p>{loading ? <span className="public-gallery-intro-skeleton" aria-hidden="true"><i/><i/></span> : media.length ? galleryText : (lang === "ar" ? "ستظهر الصور الفعلية هنا بعد إضافتها واعتماد نشرها من لوحة الإدارة." : "Les photos apparaîtront ici après leur ajout et leur validation dans l'administration.")}</p><span>{loading ? <span className="public-gallery-count-skeleton" aria-hidden="true"/> : <>{String(media.length || 0).padStart(2,"0")} <i>/ {String(media.length).padStart(2,"0")}</i></>}</span></div>
      {loading ? <PublicGallerySkeleton lang={lang}/> :
        media.length ? <PublicUpdatesGrid gridClassName="public-media-grid">{media.map((item) => {
          const caption = lang === "ar" ? item.captionAr : item.captionFr;
          return <figure className="public-media-card" key={item.id}>
            <img src={item.downloadURL} alt={lang === "ar" ? item.altAr : item.altFr} loading="lazy"/>
            {caption && <figcaption><PublicMarqueeText text={caption} lang={lang} /></figcaption>}
          </figure>;
        })}</PublicUpdatesGrid> :
        <PublicUpdatesGrid gridClassName="gallery-grid">{gallerySlots[lang].map((slot, index) => <PhotoSlot key={slot.title} title={slot.title} category={slot.category} index={index} lang={lang} />)}</PublicUpdatesGrid>}
    </div></section>
  </>;
}
