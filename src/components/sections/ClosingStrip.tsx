import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";

export function ClosingStrip({ title, text }: { title: string; text: string }) {
  const { lang } = useSiteLanguage();
  return <section className="closing-section"><div className="container closing-inner">
    <div><h2>{title}</h2><p>{text}</p></div>
    <Link className="button button-gold" to={localizedPath(lang, "/contact")}>{content[lang].common.quote}<span>↗</span></Link>
  </div></section>;
}
