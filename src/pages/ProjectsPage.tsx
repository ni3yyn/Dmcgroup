import { useEffect, useState } from "react";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";
import { BannerAtmosphere } from "../components/brand/BannerAtmosphere";
import { getPublishedProjects, type PublicProject } from "../lib/publicContent";

export default function ProjectsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.projects;
  const [projects, setProjects] = useState<PublicProject[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    getPublishedProjects().then((result) => { if (active) setProjects(result); })
      .catch(() => { if (active) setProjects([]); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section public-projects-section"><div className="container">
      {loading ? <div className="public-content-loading" aria-live="polite">{lang === "ar" ? "جارٍ تحميل المشاريع..." : "Chargement des projets..."}</div> :
        projects.length === 0 ? <div className="empty-projects"><div className="empty-projects-mark"><span>DMC</span><i /></div>
          <h2>{t.common.noProjectsTitle}</h2><p>{t.common.noProjects}</p>
        </div> :
        <div className="public-project-grid">{projects.map((project) => <article className="public-project-card" key={project.id}>
          {project.coverImageUrl && <div className="public-project-image"><img src={project.coverImageUrl} alt={lang === "ar" ? project.titleAr || project.titleFr : project.titleFr || project.titleAr} loading="lazy"/></div>}
          <div className="public-project-copy">
            <BannerAtmosphere variant="card" />
            <div className="public-project-meta"><span>{categoryName(project.category, lang)}</span>{project.completedAt && <time>{project.completedAt}</time>}</div>
            <h2>{lang === "ar" ? project.titleAr || project.titleFr : project.titleFr || project.titleAr}</h2>
            {(lang === "ar" ? project.summaryAr || project.summaryFr : project.summaryFr || project.summaryAr) && <p>{lang === "ar" ? project.summaryAr || project.summaryFr : project.summaryFr || project.summaryAr}</p>}
            {project.location && <span className="public-project-location">{project.location}</span>}
          </div>
        </article>)}</div>}
    </div></section>
  </>;
}

function categoryName(category: string, lang: "ar" | "fr") {
  const names: Record<string, { ar: string; fr: string }> = {
    cleaning: { ar: "التنظيف", fr: "Nettoyage" },
    construction: { ar: "البناء والتهيئة", fr: "Construction et aménagement" },
    maintenance: { ar: "الصيانة التقنية", fr: "Maintenance technique" },
    "real-estate": { ar: "الخدمات العقارية", fr: "Services immobiliers" },
  };
  return names[category]?.[lang] || (lang === "ar" ? "مشروع" : "Projet");
}
