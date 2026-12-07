import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { logoSrc } from "../config/assets";

export default function Header() {
  const { lang, setLang } = useSiteLanguage();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const t = content[lang];
  const navItems = [
    { path: "/", label: t.nav.home },
    { path: "/about", label: t.nav.about },
    { path: "/services", label: t.nav.services },
    { path: "/sectors", label: t.nav.sectors },
    { path: "/projects", label: t.nav.projects },
  ];

  useEffect(() => {
    if (!menuOpen) return;

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      setMenuOpen(false);
      menuToggleRef.current?.focus();
    }

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header className="site-header">
      <div className="header-inner">
        <Link className="brand" to={localizedPath(lang)} onClick={closeMenu} aria-label="DMC Group">
          <img className="brand-logo" src={logoSrc} alt="DMC Group" />
        </Link>
        <button
          ref={menuToggleRef}
          className="menu-toggle"
          type="button"
          aria-label={lang === "ar" ? "القائمة" : "Menu"}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span /><span />
        </button>
        <nav id="site-navigation" className={"main-nav" + (menuOpen ? " is-open" : "")} aria-label={t.nav.home}>
          <div className="main-nav-inner">
            {navItems.map((item) => (
              <Link key={item.path} to={localizedPath(lang, item.path)} onClick={closeMenu}>{item.label}</Link>
            ))}
            <Link className="mobile-contact-link" to={localizedPath(lang, "/contact")} onClick={closeMenu}>{t.nav.contact}</Link>
          </div>
        </nav>
        <div className="header-actions">
          <button className="language-switch" type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} aria-label={lang === "ar" ? "Passer en français" : "Switch to Arabic"}>
            {lang === "ar" ? "FR" : "ع"}
          </button>
          <Link className="button button-small button-gold desktop-quote" to={localizedPath(lang, "/contact")}>{t.common.quote}<span>↗</span></Link>
        </div>
      </div>
    </header>
  );
}
