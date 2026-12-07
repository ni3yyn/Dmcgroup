import { Link, useLocation } from "react-router-dom";
import { BrandDivider } from "../brand/BrandGraphics";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import { content } from "../../content";
import { Eyebrow } from "./Eyebrow";

export function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  const { lang } = useSiteLanguage();
  const location = useLocation();
  const t = content[lang];
  const currentPath = location.pathname.replace(/^\\/(?:ar|fr)(?=\\/|$)/, "").replace(/^\\//, "");
  const pageKey = currentPath as "about" | "services" | "sectors" | "projects" | "contact";
  const pageLabel = t.nav[pageKey];
  return <section className="page-intro">
    <div className="container">
      <nav className="breadcrumbs" aria-label={lang === "ar" ? "مسار التنقل" : "Fil d’Ariane"}>
        <ol>
          <li><Link to={localizedPath(lang)}>{t.nav.home}</Link></li>
          <li aria-hidden="true"><span>/</span></li>
          <li aria-current="page">{pageLabel || title}</li>
        </ol>
      </nav>
      <Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p>
    </div>
    <BrandDivider className="intro-divider" />
  </section>;
}
