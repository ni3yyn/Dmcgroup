import { Link } from "react-router-dom";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { BrandDivider } from "../components/brand/BrandGraphics";

export default function Footer() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <footer className="site-footer">
    <BrandDivider tone="dark" className="footer-divider" />
    <div className="container footer-main">
      <div className="footer-brand-block">
        <Link className="brand brand-footer" to="/"><span className="brand-mark">DMC</span><span className="brand-caption">GROUP</span></Link>
        <p>{t.footer.description}</p>
      </div>
      <div className="footer-links"><h3>{t.footer.links}</h3>
        <Link to="/about">{t.nav.about}</Link><Link to="/services">{t.nav.services}</Link>
        <Link to="/sectors">{t.nav.sectors}</Link><Link to="/projects">{t.nav.projects}</Link>
      </div>
      <div className="footer-links"><h3>{t.nav.contact}</h3>
        {contactInfo.phone && <a href={"tel:" + contactInfo.phone}>{contactInfo.phone}</a>}
        {contactInfo.email && <a href={"mailto:" + contactInfo.email}>{contactInfo.email}</a>}
        {contactInfo.address && <span>{contactInfo.address}</span>}
        <Link to="/contact">{t.common.quote} ↗</Link>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>© {new Date().getFullYear()} DMC Group. {t.footer.rights}</span>
      <span>{lang === "ar" ? "موقع الشركة الرسمي" : "Site officiel de l'entreprise"}</span>
    </div>
  </footer>;
}
