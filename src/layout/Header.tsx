import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import { logoSrc } from "../config/assets";

export default function Header() {
  const { lang, setLang } = useSiteLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const firstMenuLinkRef = useRef<HTMLAnchorElement>(null);
  const t = content[lang];
  const navItems = [
    { path: "/", label: t.nav.home },
    { path: "/about", label: t.nav.about },
    { path: "/services", label: t.nav.services },
    { path: "/sectors", label: t.nav.sectors },
    { path: "/projects", label: t.nav.projects },
  ];
  const currentPath = location.pathname.replace(/^\/(?:ar|fr)(?=\/|$)/, "") || "/";

  useEffect(() => {
    if (!menuOpen) return;
    document.body.classList.add("mobile-menu-open");
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuToggleRef.current?.focus();
      }
      if (event.key === "Tab" && headerRef.current) {
        const focusable = Array.from(headerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))
          .filter((element) => element.offsetParent !== null);
        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first.focus();
        }
      }
    }
    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) setMenuOpen(false);
    }
    function handleResize() {
      if (window.innerWidth > 760) setMenuOpen(false);
    }
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handleOutside);
    window.addEventListener("resize", handleResize, { passive: true });
    return () => {
      document.body.classList.remove("mobile-menu-open");
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handleOutside);
      window.removeEventListener("resize", handleResize);
    };
  }, [menuOpen]);

  useEffect(() => { setMenuOpen(false); }, [location.pathname]);

  function closeMenu() { setMenuOpen(false); }

  return (
    <header ref={headerRef} className="site-header">
      <div className="header-inner">
        <Link className="brand" to={localizedPath(lang)} onClick={closeMenu} aria-label="DMC Group">
          <img className="brand-logo" src={logoSrc} alt="DMC Group" width="124" height="64" fetchPriority="high" />
        </Link>
        <button
          ref={menuToggleRef}
          className="menu-toggle"
          type="button"
          aria-label={lang === "ar" ? "القائمة" : "Menu"}
          aria-expanded={menuOpen}
          aria-controls="site-navigation"
          onClick={() => {
            const opening = !menuOpen;
            setMenuOpen(opening);
            if (opening) requestAnimationFrame(() => firstMenuLinkRef.current?.focus());
          }}
        >
          <span /><span />
        </button>
        <nav id="site-navigation" className={"main-nav" + (menuOpen ? " is-open" : "")} aria-label={t.nav.home} aria-hidden={undefined}>
          <div className="main-nav-inner">
            {navItems.map((item, index) => (
              <Link
                key={item.path}
                ref={index === 0 ? firstMenuLinkRef : undefined}
                to={localizedPath(lang, item.path)}
                onClick={closeMenu}
                aria-current={currentPath === item.path ? "page" : undefined}
              >{item.label}</Link>
            ))}
            <Link className="mobile-contact-link" to={localizedPath(lang, "/contact")} onClick={closeMenu} aria-current={currentPath === "/contact" ? "page" : undefined}>{t.nav.contact}</Link>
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
