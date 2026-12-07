import { useEffect } from "react";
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
import ContactPage from "../pages/ContactPage";
import Header from "./Header";
import Footer from "./Footer";
import SiteUtilities from "../components/common/SiteUtilities";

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
    <Route path="contact" element={<ContactPage />} />
    <Route path="*" element={<Navigate to={`/${lang}`} replace />} />
  </Routes>;
}

export default function SiteLayout() {
  const { lang } = useSiteLanguage();
  const location = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    const pages = content[lang].pages;
    const path = location.pathname.replace(/^\/(?:ar|fr)(?=\/|$)/, "") || "/";
    const serviceId = path.match(/^\/services\/([^/]+)/)?.[1] as keyof typeof content.ar.services[number] | undefined;
    const service = content[lang].services.find((item) => item.id === serviceId);
    const title = path === "/about" ? pages.about.title
      : path === "/services" ? pages.services.title
      : path === "/gallery" ? pages.gallery.title
      : path === "/sectors" ? pages.sectors.title
      : path === "/projects" ? pages.projects.title
      : path === "/contact" ? pages.contact.title
      : service?.title || content[lang].home.titleA + " " + content[lang].home.titleB;
    document.title = title + " | DMC Group";
    const description = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    const pageIntro = document.querySelector<HTMLElement>(".page-intro p");
    const homeDescription = document.querySelector<HTMLElement>(".hero-description");
    if (description) description.content = (pageIntro?.textContent || homeDescription?.textContent || title).trim().slice(0, 160);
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
