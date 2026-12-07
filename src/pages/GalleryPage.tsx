import { content, gallerySlots } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import PhotoSlot from "../components/common/PhotoSlot";

export default function GalleryPage() {
  const { lang } = useSiteLanguage();
  const page = content[lang].pages.gallery;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section gallery-section"><div className="container">
      <div className="gallery-intro-row"><p>{lang === "ar" ? "هذه مواضع مخصصة للصور؛ لا تمثل صوراً لمشاريع منفذة. ستُستبدل بصور فعلية بعد توثيقها واعتماد نشرها." : "Ces emplacements sont réservés aux photos. Ils ne représentent pas des projets réalisés ; les visuels réels seront ajoutés après documentation et autorisation."}</p><span>06 <i>/ 00</i></span></div>
      <div className="gallery-grid">{gallerySlots[lang].map((slot, index) => <PhotoSlot key={slot.title} title={slot.title} category={slot.category} index={index} />)}</div>
    </div></section>
  </>;
}
