import { useEffect, useState } from "react";
import { content, gallerySlots } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import PhotoSlot from "../components/common/PhotoSlot";
import { getPublishedMedia, type PublicMedia } from "../lib/publicContent";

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
      <div className="gallery-intro-row"><p>{media.length ? galleryText : (lang === "ar" ? "ستظهر الصور الفعلية هنا بعد إضافتها واعتماد نشرها من لوحة الإدارة." : "Les photos apparaîtront ici après leur ajout et leur validation dans l'administration.")}< /p><span>{String(media.length || 0).padStart(2,"0")} <i>/ {String(media.length).padStart(2,"0")}</i></span></div>
      {loading ? <div className="public-content-loading" aria-live="polite">{lang === "ar" ? "جارٍ تحميل الصور..." : "Chargement des photos..."}</div> :
        media.length ? <div className="public-media-grid">{media.map((item) => <figure className="public-media-card" key={item.id}>
          <img src={item.downloadURL} alt={lang === "ar" ? item.altAr : item.altFr} loading="lazy"/>
          {(lang === "ar" ? item.captionAr : item.captionFr) && <figcaption>{lang === "ar" ? item.captionAr : item.captionFr}</figcaption>}
        </figure>)}</div> :
        <div className="gallery-grid">{gallerySlots[lang].map((slot, index) => <PhotoSlot key={slot.title} title={slot.title} category={slot.category} index={index} />)}</div>}
    </div></section>
  </>;
}
