
import { createContext, type FormEvent, type ReactNode, useContext, useEffect, useState } from "react";
import { Link, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { content, Language } from "./content";
import { BrandDivider, DetailBullet, SectorGlyph, ServiceCardFrame, ServiceIllustration, type ServiceArtKind } from "./BrandGraphics";

const logoSrc = `${import.meta.env.BASE_URL}assets/dmc-group-mark.png`;

type LanguageContextValue = { lang: Language; setLang: (language: Language) => void };
const LanguageContext = createContext<LanguageContextValue | null>(null);

function useSiteLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("Missing language provider");
  return value;
}

const contactInfo = {
  phone: import.meta.env.VITE_PHONE as string | undefined,
  whatsapp: import.meta.env.VITE_WHATSAPP_NUMBER as string | undefined,
  email: import.meta.env.VITE_EMAIL as string | undefined,
  address: import.meta.env.VITE_ADDRESS as string | undefined,
};

export default function App() {
  const [lang, setLang] = useState<Language>(() => localStorage.getItem("dmc-language") === "fr" ? "fr" : "ar");

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
    localStorage.setItem("dmc-language", lang);
  }, [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang }}>
      <SiteLayout />
    </LanguageContext.Provider>
  );
}

function SiteLayout() {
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

function Header() {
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
        <Link className="brand" to="/" onClick={() => setMenuOpen(false)} aria-label="DMC Group">
          <img className="brand-logo" src={logoSrc} alt="DMC Group" />
        </Link>
        <button className="menu-toggle" type="button" aria-label="Menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}>
          <span /><span />
        </button>
        <nav className={"main-nav" + (menuOpen ? " is-open" : "")} aria-label="Main navigation">
          {navItems.map((item) => <Link key={item.path} to={item.path} onClick={() => setMenuOpen(false)}>{item.label}</Link>)}
          <Link className="mobile-contact-link" to="/contact" onClick={() => setMenuOpen(false)}>{t.nav.contact}</Link>
        </nav>
        <div className="header-actions">
          <button className="language-switch" type="button" onClick={() => setLang(lang === "ar" ? "fr" : "ar")} aria-label={lang === "ar" ? "Passer en français" : "Switch to Arabic"}>
            {lang === "ar" ? "FR" : "ع"}
          </button>
          <Link className="button button-small button-gold desktop-quote" to="/contact">{t.common.quote}</Link>
        </div>
      </div>
    </header>
  );
}

function Eyebrow({ children, light = false }: { children: ReactNode; light?: boolean }) {
  return <span className={"eyebrow" + (light ? " eyebrow-light" : "")}><svg className="eyebrow-mark" viewBox="0 0 28 10" aria-hidden="true"><path d="M1 5H20M23 2L26 5L23 8" /></svg>{children}</span>;
}

function PageIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <section className="page-intro"><div className="container">
    <Eyebrow>{eyebrow}</Eyebrow><h1>{title}</h1><p>{text}</p>
  </div><BrandDivider className="intro-divider" /></section>;
}

function SectionHeading({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return <div className="section-heading">
    <Eyebrow>{eyebrow}</Eyebrow>
    <div className="section-heading-main"><h2>{title}</h2><p>{text}</p></div>
  </div>;
}

function HomePage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <>
    <section className="hero">
      <div className="hero-gridlines" aria-hidden="true" />
      <div className="container hero-inner">
        <div className="hero-copy">
          <Eyebrow light>{t.home.eyebrow}</Eyebrow>
          <h1>{t.home.titleA}<br /><em>{t.home.titleB}</em></h1>
          <p className="hero-description">{t.home.description}</p>
          <div className="hero-actions">
            <Link className="button button-gold" to="/contact">{t.common.quote}<span>↗</span></Link>
            <Link className="text-link text-link-light" to="/services">{t.common.discover}<span>↗</span></Link>
          </div>
          <p className="hero-note"><span className="note-line" />{t.home.trust}</p>
        </div>
        <div className="hero-visual" role="img" aria-label={lang === "ar" ? "رسم معماري تجريدي" : "Illustration architecturale"}>
          <div className="visual-orbit orbit-one" /><div className="visual-orbit orbit-two" />
          <div className="visual-building">
            <div className="building-roof" />
            <div className="building-face face-main"><div className="building-windows">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div></div>
            <div className="building-face face-side" /><div className="building-base" />
          </div>
          <div className="visual-stamp"><span>DMC</span><small>GROUP</small></div>
          <div className="visual-caption"><span>01 / 04</span><span>{lang === "ar" ? "عناية · جودة · التزام" : "SOIN · QUALITÉ · ENGAGEMENT"}</span></div>
        </div>
      </div>
      <div className="hero-bottom-rule" />
    </section>
    <BrandDivider className="home-divider" />

    <section className="section section-services"><div className="container">
      <SectionHeading eyebrow={t.home.servicesEyebrow} title={t.home.servicesTitle} text={t.home.servicesText} />
      <div className="service-grid">
        {t.services.map((service) => <Link className="service-card" to="/services" key={service.id}>
          <span className="card-number">{service.number}</span><span className="card-arrow">↗</span>
          <ServiceCardFrame />
          <span className="service-art-wrap"><ServiceIllustration kind={service.id as ServiceArtKind} /></span>
          <h3>{service.title}</h3><p>{service.summary}</p><span className="card-link">{t.common.viewDetails}</span>
        </Link>)}
      </div>
      <div className="section-link-row"><Link className="text-link" to="/services">{t.common.allServices}<span>↗</span></Link></div>
    </div></section>

    <section className="section section-sectors"><div className="container">
      <SectionHeading eyebrow={t.home.sectorsEyebrow} title={t.home.sectorsTitle} text={t.home.sectorsText} />
      <div className="sector-grid">
        {t.sectors.map((sector, i) => <div className="sector-item" key={sector.title}>
          <span className="sector-index">0{i + 1}</span><SectorGlyph index={i} /><div className="sector-copy"><h3>{sector.title}</h3><p>{sector.text}</p></div>
        </div>)}
      </div>
    </div></section>

    <section className="section section-about"><div className="container about-panel">
      <div className="about-emblem"><img src={logoSrc} alt="DMC Group" /><i /></div>
      <div className="about-copy"><Eyebrow>{t.home.aboutEyebrow}</Eyebrow><h2>{t.home.aboutTitle}</h2><p>{t.home.aboutText}</p>
        <Link className="text-link" to="/about">{t.home.aboutLink}<span>↗</span></Link>
      </div>
    </div></section>

    <ClosingStrip title={t.home.closingTitle} text={t.home.closingText} />
  </>;
}

function AboutPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.about;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container about-detail-grid">
      <div className="about-detail-mark"><img src={logoSrc} alt="DMC Group" /><div className="mark-line" /></div>
      <div className="about-detail-copy"><Eyebrow>{page.sectionTitle}</Eyebrow><h2>{page.sectionText}</h2>
        <div className="principle-grid">
          {t.principles.map((item, i) => <div className="principle" key={item.title}>
            <span>0{i + 1}</span><h3>{item.title}</h3><p>{item.text}</p>
          </div>)}
        </div>
      </div>
    </div></section>
    <ContactStrip />
  </>;
}

function ServicesPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.services;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section section-services-detail"><div className="container">
      {t.services.map((service) => <article className="service-detail" id={service.id} key={service.id}>
        <div className="service-detail-aside"><span>{service.number}</span><ServiceIllustration kind={service.id as ServiceArtKind} className="service-detail-illustration" /><i /></div>
        <div className="service-detail-body"><h2>{service.title}</h2><p className="service-detail-summary">{service.summary}</p>
          <ul>{service.items.map((item) => <li key={item}><DetailBullet />{item}</li>)}</ul>
        </div>
      </article>)}
      <p className="scope-note">{lang === "ar"
        ? "تُحدد تفاصيل كل خدمة ونطاق تنفيذها وفق طبيعة الموقع والاتفاق والاختصاصات والمعدات المتوفرة."
        : "Les détails et le périmètre de chaque prestation sont définis selon le site, l'accord conclu, les compétences et les équipements disponibles."}</p>
    </div></section>
    <ContactStrip />
  </>;
}

function SectorsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.sectors;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container sector-grid sector-grid-large">
      {t.sectors.map((sector, i) => <article className="sector-item" key={sector.title}>
        <span className="sector-index">0{i + 1}</span><SectorGlyph index={i} /><div className="sector-copy"><h2>{sector.title}</h2><p>{sector.text}</p></div>
      </article>)}
    </div></section>
    <ContactStrip />
  </>;
}

function ProjectsPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.projects;
  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section"><div className="container">
      <div className="empty-projects"><div className="empty-projects-mark"><span>DMC</span><i /></div>
        <h2>{t.common.noProjectsTitle}</h2><p>{t.common.noProjects}</p>
      </div>
    </div></section>
  </>;
}

function ContactPage() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  const page = t.pages.contact;
  const endpoint = import.meta.env.VITE_LEADS_ENDPOINT as string | undefined;
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!endpoint) return;
    const form = event.currentTarget;
    setStatus("sending");
    try {
      const response = await fetch(endpoint, { method: "POST", body: new FormData(form) });
      if (!response.ok) throw new Error("Request failed");
      setStatus("sent");
      form.reset();
    } catch {
      setStatus("error");
    }
  }

  return <>
    <PageIntro eyebrow={page.eyebrow} title={page.title} text={page.intro} />
    <section className="section contact-section"><div className="container contact-grid">
      <div className="contact-aside"><Eyebrow>DMC GROUP</Eyebrow><h2>{t.common.contactTitle}</h2><p>{t.common.contactText}</p>
        <div className="contact-details">
          {contactInfo.phone && <a href={"tel:" + contactInfo.phone}><span>{lang === "ar" ? "الهاتف" : "Téléphone"}</span><strong>{contactInfo.phone}</strong></a>}
          {contactInfo.whatsapp && <a href={"https://wa.me/" + contactInfo.whatsapp.replace(/\D/g, "")} target="_blank" rel="noreferrer"><span>WhatsApp</span><strong>{contactInfo.whatsapp}</strong></a>}
          {contactInfo.email && <a href={"mailto:" + contactInfo.email}><span>{lang === "ar" ? "البريد الإلكتروني" : "E-mail"}</span><strong>{contactInfo.email}</strong></a>}
          {contactInfo.address && <div><span>{lang === "ar" ? "العنوان" : "Adresse"}</span><strong>{contactInfo.address}</strong></div>}
        </div>
      </div>
      <form className="quote-form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>{t.form.name}<input name="name" placeholder={t.form.namePlaceholder} required /></label>
          <label>{t.form.company}<input name="company" placeholder={t.form.companyPlaceholder} /></label>
        </div>
        <div className="form-row">
          <label>{t.form.phone}<input name="phone" type="tel" placeholder={t.form.phonePlaceholder} required /></label>
          <label>{t.form.email}<input name="email" type="email" placeholder={t.form.emailPlaceholder} required /></label>
        </div>
        <div className="form-row">
          <label>{t.form.service}<select name="service" required defaultValue="">
            <option value="" disabled>{t.form.chooseService}</option>
            {t.services.map((service) => <option value={service.id} key={service.id}>{service.title}</option>)}
          </select></label>
          <label>{t.form.location}<input name="location" placeholder={t.form.locationPlaceholder} required /></label>
        </div>
        <label>{t.form.details}<textarea name="details" rows={5} placeholder={t.form.detailsPlaceholder} required /></label>
        <label className="file-field">{t.form.attachments}<input name="attachments" type="file" accept="image/*" multiple /></label>
        {!endpoint && <p className="form-note">{t.common.formPending}</p>}
        {status === "sent" && <p className="form-status success">{t.common.sent}</p>}
        {status === "error" && <p className="form-status error">{t.common.failed}</p>}
        <button className="button button-navy form-submit" type="submit" disabled={!endpoint || status === "sending"}>
          {status === "sending" ? t.common.sending : t.common.send}<span>↗</span>
        </button>
      </form>
    </div></section>
  </>;
}

function ClosingStrip({ title, text }: { title: string; text: string }) {
  const { lang } = useSiteLanguage();
  return <section className="closing-section"><div className="container closing-inner">
    <div><h2>{title}</h2><p>{text}</p></div>
    <Link className="button button-gold" to="/contact">{content[lang].common.quote}<span>↗</span></Link>
  </div></section>;
}

function ContactStrip() {
  const { lang } = useSiteLanguage();
  return <ClosingStrip title={content[lang].common.contactTitle} text={content[lang].common.contactText} />;
}

function Footer() {
  const { lang } = useSiteLanguage();
  const t = content[lang];
  return <footer className="site-footer">
    <BrandDivider tone="dark" className="footer-divider" />
    <div className="container footer-main">
      <div className="footer-brand-block">
        <Link className="brand brand-footer" to="/"><span className="brand-mark">DMC</span><span className="brand-caption">GROUP</span></Link>
        <p>{t.footer.description}</p>
      </div>
      <div className="footer-links"><h3>{t.footer.links}</h3>
        <Link to="/about">{t.nav.about}</Link><Link to="/services">{t.nav.services}</Link>
        <Link to="/sectors">{t.nav.sectors}</Link><Link to="/projects">{t.nav.projects}</Link>
      </div>
      <div className="footer-links"><h3>{t.nav.contact}</h3>
        {contactInfo.phone && <a href={"tel:" + contactInfo.phone}>{contactInfo.phone}</a>}
        {contactInfo.email && <a href={"mailto:" + contactInfo.email}>{contactInfo.email}</a>}
        {contactInfo.address && <span>{contactInfo.address}</span>}
        <Link to="/contact">{t.common.quote} ↗</Link>
      </div>
    </div>
    <div className="container footer-bottom">
      <span>© {new Date().getFullYear()} DMC Group. {t.footer.rights}</span>
      <span>{lang === "ar" ? "موقع الشركة الرسمي" : "Site officiel de l'entreprise"}</span>
    </div>
  </footer>;
}
