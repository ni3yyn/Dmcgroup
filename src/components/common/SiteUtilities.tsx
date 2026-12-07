import { useEffect, useState } from "react";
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
        const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
        root.style.setProperty("--reading-progress", String(progress));
        setShowTop(window.scrollY > 520);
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
    };
  }, [location.pathname]);

  return (
    <>
      <div className="reading-progress" aria-hidden="true" />
      <button
        className={"back-to-top" + (showTop ? " is-visible" : "")}
        type="button"
        aria-label={lang === "ar" ? "العودة إلى أعلى الصفحة" : "Retour en haut de page"}
        tabIndex={showTop ? 0 : -1}
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      >
        <span aria-hidden="true">↑</span>
      </button>
    </>
  );
}
