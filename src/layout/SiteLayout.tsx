import { useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { content } from "../content";
import { useSiteLanguage } from "../contexts/LanguageContext";
import HomePage from "../pages/HomePage";
import AboutPage from "../pages/AboutPage";
import ServicesPage from "../pages/ServicesPage";
import SectorsPage from "../pages/SectorsPage";
import ProjectsPage from "../pages/ProjectsPage";
import ContactPage from "../pages/ContactPage";
import Header from "./Header";
import Footer from "./Footer";

export default function SiteLayout() {
  const { lang } = useSiteLanguage();
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
    const pages = content[lang].pages;
    const path = location.pathname;
    const title = path === "/about" ? pages.about.title
      : path === "/services" ? pages.services.title
      : path === "/sectors" ? pages.sectors.title
      : path === "/projects" ? pages.projects.title
      : path === "/contact" ? pages.contact.title
      : content[lang].home.titleA + " " + content[lang].home.titleB;
    document.title = title + " | DMC Group";
  }, [location.pathname, lang]);

  useEffect(() => {
    const main = document.querySelector<HTMLElement>(".page-main");
    if (!main || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;

    const targets = main.querySelectorAll<HTMLElement>(
      ".page-intro > .container, .section-heading, .service-card, .sector-item, .about-panel, .about-detail-mark, .about-detail-copy, .service-detail, .principle, .empty-projects, .contact-aside, .quote-form, .closing-inner"
    );

    const observer = new IntersectionObserver((entries, activeObserver) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        activeObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -42px 0px" });

    targets.forEach((target) => {
      target.classList.add("motion-reveal");
      observer.observe(target);
    });

    return () => observer.disconnect();
  }, [location.pathname, lang]);

  return (
    <>
      <Header />
      <main className="page-main" key={location.pathname}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/sectors" element={<SectorsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
    </>
  );
}
