import { Link } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { contactInfo } from "../config/contactInfo";
import { BrandDivider } from "../components/brand/BrandGraphics";
import { BrandAtmosphere } from "../components/brand/BrandAtmosphere";
import { footerLogoSrc } from "../config/assets";

export default function Footer() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <footer className="site-footer">
    <BrandAtmosphere tone="dark" />
    <BrandDivider tone="dark" className="footer-divider" />
    <div className="container footer-main">
      <div className="footer-brand-block">
        <Link className="brand brand-footer" to={localizedPath(lang)} aria-label="DMC Group"><img className="footer-logo" src={footerLogoSrc} alt="DMC Group" width="176" height="46" loading="lazy" decoding="async" /></Link>
        <p>{t.footer.description}</p>
      </div>
      <div className="footer-links"><h3>{t.footer.links}</h3>
        <Link to={localizedPath(lang, "/about")}>{t.nav.about}</Link><Link to={localizedPath(lang, "/services")}>{t.nav.services}</Link>
        <Link to={localizedPath(lang, "/sectors")}>{t.nav.sectors}</Link><Link to={localizedPath(lang, "/projects")}>{t.nav.projects}</Link><Link to={localizedPath(lang, "/updates")}>{t.nav.updates}</Link>
      </div>
      <div className="footer-links"><h3>{t.nav.contact}</h3>
        {contactInfo.phone && <a href={"tel:" + contactInfo.phone}>{contactInfo.phone}</a>}
        {contactInfo.email && <a href={"mailto:" + contactInfo.email}>{contactInfo.email}</a>}
        {contactInfo.address && <span>{contactInfo.address}</span>}
        <Link to={localizedPath(lang, "/contact")}>{t.common.quote} ↗</Link>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>© {new Date().getFullYear()} DMC Group. {t.footer.rights}</span>
      <span>{lang === "ar" ? "موقع الشركة الرسمي" : "Site officiel de l'entreprise"}</span>
    </div>
  </footer>;
}
