import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import separatorMark from "../../assets/dmc-separator-mark.svg";
import "./home-about.css";

export default function HomeAbout() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <section className="section section-about">
    <div className="container about-panel">
      <div className="about-emblem"><img src={separatorMark} alt="DMC Group" loading="lazy" decoding="async" /><i /></div>
      <div className="about-copy">
        <h2>{t.home.aboutTitle}</h2>
        <p>{t.home.aboutText}</p>
        <Link className="text-link" to={localizedPath(lang, "/about")}>{t.home.aboutLink}<span>↗</span></Link>
      </div>
    </div>
  </section>;
}
