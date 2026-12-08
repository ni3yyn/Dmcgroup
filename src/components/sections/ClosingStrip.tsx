import { Link } from "react-router-dom";
import { content } from "../../content";
import { localizedPath, useSiteLanguage } from "../../contexts/LanguageContext";
import "./closing-strip.css";

type ClosingStripProps = {
  title?: string;
  text?: string;
};

export function ClosingStrip({ title, text }: ClosingStripProps = {}) {
  const { lang } = useSiteLanguage();
  const t = content[lang];

  return <section className="closing-section">
    <div className="container closing-inner">
      <div>
        <h2>{title ?? t.home.closingTitle}</h2>
        <p>{text ?? t.home.closingText}</p>
      </div>
      <Link className="button button-gold" to={localizedPath(lang, "/contact")}>
        {t.common.quote}<span>↗</span>
      </Link>
    </div>
  </section>;
}
