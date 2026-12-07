import { useState } from "react";
import { Link } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { logoSrc } from "../config/assets";

export default function Header() {
  const { lang, setLang } = useSiteLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const t = content[lang];
  const navItems = [
    { path: "/", label: t.nav.home },
    { path: "/about", label: t.nav.about },
    { path: "/services", label: t.nav.services },
    { path: "/sectors", label: t.nav.sectors },
    { path: "/projects", label: t.nav.projects },
  ];

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to={localizedPath(lang)} onClick={() => setMenuOpen(false)} aria-label="DMC Group">
          <img className="brand-logo" src={logoSrc} alt="DMC Group" />
        </Link>
        <button className="menu-toggle" type="button" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
        <nav className={"main-nav" + (menuOpen ? " is-open" : "")} aria-label="Main navigation">
          {navItems.map((item) => <Link key={item.path} to={localizedPath(lang, item.path)} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}
          <Link className="mobile-contact-link" to={localizedPath(lang, "/contact")} onClick={() => setMenuOpen(false)}>{t.nav.contact}</Link>
        </nav>
        <div className="header-actions">
          <button className="language-switch" type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} aria-label={lang === "ar" ? "Passer en français" : "Switch to Arabic"}>
            {lang === "ar" ? "FR" : "ع"}
          </button>
          <Link className="button button-small button-gold desktop-quote" to={localizedPath(lang, "/contact")}>{t.common.quote}</Link>
        </div>
      </div>
    </header>
  );
}
