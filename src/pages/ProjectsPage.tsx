import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { PageIntro } from "../components/common/PageIntro";

export default function ProjectsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.projects;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container">
      <div className="empty-projects"><div className="empty-projects-mark"><span>DMC</span><i /></div>
        <h2>{t.common.noProjectsTitle}</h2><p>{t.common.noProjects}</p>
      </div>
    </div></section>
  </>;
}
