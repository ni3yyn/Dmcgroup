import { useEffect, useState } from "react";
import Lenis from "lenis";
import { useLocation } from "react-router-dom";
import { useSiteLanguage } from "../../contexts/LanguageContext";

export default function SiteUtilities() {
  const { lang } = useSiteLanguage();
  const location = useLocation();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = document.documentElement;
        const max = root.scrollHeight - window.innerHeight;
        const y = window.scrollY;
        const progress = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;
        root.style.setProperty("--reading-progress", String(progress));
        document.querySelector(".site-header")?.classList.toggle("is-scrolled", y > 12);
        const shouldShowTop = y > 520;
        setShowTop((current) => current === shouldShowTop ? current : shouldShowTop);
      });
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      document.documentElement.style.removeProperty("--reading-progress");
      document.querySelector(".site-header")?.classList.remove("is-scrolled");
    };
  }, [location.pathname]);

  return <>
    <div className="reading-progress" aria-hidden="true" />
    <button className={"back-to-top" + (showTop ? " is-visible" : "")} type="button"
      aria-label={lang === "ar" ? "العودة إلى أعلى الصفحة" : "Retour en haut de page"}
      tabIndex={showTop ? 0 : -1}
      onClick={() => {
        const lenis = Lenis.get(document.documentElement);
        if (lenis) lenis.scrollTo(0);
        else window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }}>
      <span aria-hidden="true">↑</span>
    </button>
  </>;
}
