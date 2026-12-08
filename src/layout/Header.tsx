import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { content } from "../content";
import { localizedPath, useSiteLanguage } from "../contexts/LanguageContext";
import separatorMark from "../assets/dmc-separator-mark.svg";

export default function Header() {
  const { lang, setLang } = useSiteLanguage();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const t = content[lang];

  const navItems = [
    { path: "/", label: t.nav.home },
    { path: "/about", label: t.nav.about },
    { path: "/services", label: t.nav.services },
    { path: "/sectors", label: t.nav.sectors },
    { path: "/projects", label: t.nav.projects },
    { path: "/updates", label: t.nav.updates },
    { path: "/gallery", label: t.nav.gallery },
  ];

  const currentPath =
    location.pathname.replace(/^\/(?:ar|fr)(?=\/|$)/, "").replace(/\/+$/, "") || "/";

  useEffect(() => {
    function updateScrollState() {
      const next = window.scrollY > 8;
      setIsScrolled((current) => current === next ? current : next);
    }

    updateScrollState();
    window.addEventListener("scroll", updateScrollState, { passive: true });
    return () => window.removeEventListener("scroll", updateScrollState);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    document.body.classList.add("mobile-menu-open");
    navRef.current?.querySelector<HTMLElement>('a[href]')?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setMenuOpen(false);
        menuToggleRef.current?.focus();
        return;
      }

      if (event.key === "Tab" && headerRef.current) {
        const focusable = Array.from(
          headerRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
        ).filter((element) => element.offsetParent !== null);

        if (!focusable.length) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }

    function handleOutside(event: PointerEvent) {
      if (event.target instanceof Node && !headerRef.current?.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    function handleResize() {
      if (window.innerWidth > 1160) setMenuOpen(false);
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

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  function closeMenu() {
    setMenuOpen(false);
  }

  return (
    <header
      ref={headerRef}
      className={"site-header" + (isScrolled ? " is-scrolled" : "")}
    >
      <div className="header-inner">
        <Link
          className="brand"
          to={localizedPath(lang)}
          onClick={closeMenu}
          aria-label={lang === "ar" ? "الصفحة الرئيسية — DMC Group" : "Accueil — DMC Group"}
        >
          <img
            className="brand-symbol"
            src={separatorMark}
            alt=""
            width="100"
            height="85"
            fetchPriority="high"
            draggable={false}
          />
          <span className="brand-wordmark">DMC GROUP</span>
        </Link>

        <nav
          ref={navRef}
          id="site-navigation"
          className={"main-nav" + (menuOpen ? " is-open" : "")}
          data-lenis-prevent
          aria-label={lang === "ar" ? "التنقل الرئيسي" : "Navigation principale"}
        >
          <div className="main-nav-inner">
            {navItems.map((item) => (
              <Link
                key={item.path}
                to={localizedPath(lang, item.path)}
                onClick={closeMenu}
                aria-current={
                  currentPath === item.path ||
                  (item.path === "/services" && currentPath.startsWith("/services/"))
                    ? "page"
                    : undefined
                }
              >
                {item.label}
              </Link>
            ))}
            <Link
              className="mobile-contact-link"
              to={localizedPath(lang, "/contact")}
              onClick={closeMenu}
              aria-current={currentPath === "/contact" ? "page" : undefined}
            >
              {t.nav.contact}
            </Link>
          </div>
        </nav>

        <div className="header-controls">
          <button
            ref={menuToggleRef}
            className="menu-toggle"
            type="button"
            aria-label={
              lang === "ar"
                ? menuOpen ? "إغلاق القائمة" : "فتح القائمة"
                : menuOpen ? "Fermer le menu" : "Ouvrir le menu"
            }
            aria-expanded={menuOpen}
            aria-controls="site-navigation"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span />
            <span />
          </button>

          <div className="header-actions">
            <button
              className="language-switch"
              type="button"
              onClick={() => setLang(lang === "ar" ? "fr" : "ar")}
              aria-label={lang === "ar" ? "التبديل إلى الفرنسية" : "Passer en arabe"}
            >
              {lang === "ar" ? "FR" : "ع"}
            </button>
            <Link
              className="button button-small button-gold desktop-quote"
              to={localizedPath(lang, "/contact")}
            >
              {t.common.quote}<span>↗</span>
            </Link>
          </div>
        </div>
      </div>
    </header>
  );
}
