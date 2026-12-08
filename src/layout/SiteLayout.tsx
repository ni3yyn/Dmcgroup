import { useEffect } from "react";
import Lenis from "lenis";
import { Navigate, Route, Routes, useLocation, useParams } from "react-router-dom";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import HomePage from "../pages/HomePage";
import AboutPage from "../pages/AboutPage";
import ServicesPage from "../pages/ServicesPage";
import ServiceDetailPage from "../pages/ServiceDetailPage";
import GalleryPage from "../pages/GalleryPage";
import SectorsPage from "../pages/SectorsPage";
import ProjectsPage from "../pages/ProjectsPage";
import UpdatesPage from "../pages/UpdatesPage";
import ContentArticlePage from "../pages/ContentArticlePage";
import ContactPage from "../pages/ContactPage";
import Header from "./Header";
import Footer from "./Footer";
import SiteUtilities from "../components/common/SiteUtilities";
import { applyPageSEO } from "../seo";

function LocalizedRoutes() {
  const { lang } = useParams<{ lang: string }>();
  if (lang !== "ar" && lang !== "fr") return <Navigate to="/ar" replace />;
  return <Routes>
    <Route index element={<HomePage />} />
    <Route path="about" element={<AboutPage />} />
    <Route path="services" element={<ServicesPage />} />
    <Route path="services/:serviceId" element={<ServiceDetailPage />} />
    <Route path="gallery" element={<GalleryPage />} />
    <Route path="sectors" element={<SectorsPage />} />
    <Route path="projects" element={<ProjectsPage />} />
    <Route path="updates" element={<UpdatesPage />} />
    <Route path="updates/:slug" element={<ContentArticlePage />} />
    <Route path="contact" element={<ContactPage />} />
    <Route path="*" element={<Navigate to={`/${lang}`} replace />} />
  </Routes>;
}

export default function SiteLayout() {
  const { lang } = useSiteLanguage();
  const location = useLocation();
  useEffect(() => {
    const lenis = new Lenis({
      autoRaf: true,
      anchors: true,
      stopInertiaOnNavigate: true,
      respectReducedMotion: true,
      syncTouch: false,
    });

    return () => lenis.destroy();
  }, []);
  useEffect(() => {
    const lenis = Lenis.get(document.documentElement);
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo({ top: 0, behavior: "auto" });
    const path = location.pathname.replace(/^\/(?:ar|fr)(?=\/|$)/, "") || "/";
    // Article documents carry their own build-time or CMS-derived SEO metadata.
    // Preserve that metadata rather than briefly replacing it with the updates-listing SEO.
    if (!/^\/updates\/[^/]+$/.test(path)) {
      applyPageSEO({ lang, path, services: content[lang].services });
    }
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [location.pathname, lang]);
  useEffect(() => {
    const main = document.querySelector<HTMLElement>(".page-main");
    if (!main || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
    const targets = main.querySelectorAll<HTMLElement>(".page-intro > .container, .section-heading, .service-card, .sector-item, .about-panel, .about-detail-mark, .about-detail-copy, .service-detail, .service-story-item, .photo-slot, .principle, .empty-projects, .contact-aside, .quote-form, .closing-inner");
    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => { if (!entry.isIntersecting) return; entry.target.classList.add("is-visible"); activeObserver.unobserve(entry.target); });
    }, { threshold: 0.12, rootMargin: "0px 0px -42px 0px" });
    targets.forEach((target) => { target.classList.add("motion-reveal"); observer.observe(target); });
    return () => observer.disconnect();
  }, [location.pathname, lang]);
  return <>
    <a className="skip-link" href="#main-content">{lang === "ar" ? "تجاوز إلى المحتوى" : "Aller au contenu"}</a>
    <Header />
    <main id="main-content" className="page-main" key={location.pathname} tabIndex={-1} aria-label={lang === "ar" ? "المحتوى الرئيسي" : "Contenu principal"}>
      <Routes><Route path="/:lang/*" element={<LocalizedRoutes />} /><Route path="*" element={<Navigate to="/ar" replace />} /></Routes>
    </main>
    <Footer /><SiteUtilities />
  </>;
}
