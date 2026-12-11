import type { Language } from "./content";
import type { SiteContent } from "./lib/contentModel";

type Service = { id: string; title: string; summary: string };
type SEOInput = { lang: Language; path: string; services: readonly Service[] };

const defaultSiteOrigin = import.meta.env.BASE_URL === "/" ? "https://dmcgroupe.com" : "https://ni3yyn.github.io";
const configuredSiteOrigin = (import.meta.env.VITE_SITE_URL as string | undefined)?.replace(/\/$/, "");
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");
const siteUrl = configuredSiteOrigin || `${defaultSiteOrigin}${basePath}`;
const brand = "DMC Group";
const socialImage = `${siteUrl}/assets/dmc-social-card.svg`;

const copy = {
  ar: {
    "/": { title: "DMC Group | خدمات التنظيف والبناء والصيانة", description: "خدمات تنظيف المباني والفنادق، وأعمال البناء والتهيئة، والصيانة التقنية والخدمات العقارية في الجزائر." },
    "/about": { title: "من نحن | DMC Group", description: "تعرّف على مجالات عمل DMC Group في تنظيف المباني والبناء والتهيئة والصيانة التقنية والخدمات العقارية." },
    "/services": { title: "خدماتنا | DMC Group", description: "استعرض خدمات تنظيف الفنادق والمباني، والبناء والترميم والتهيئة، والصيانة التقنية والخدمات العقارية." },
    "/gallery": { title: "معرض الصور | DMC Group", description: "معرض DMC Group لصور الخدمات والمواقع والمشاريع بعد توثيقها واعتماد نشرها." },
    "/sectors": { title: "القطاعات | DMC Group", description: "خدمات DMC Group للفنادق والمباني السكنية والتجارية وإدارة الأملاك والمشاريع العقارية." },
    "/projects": { title: "المشاريع | DMC Group", description: "تعرّف على مشاريع وأعمال DMC Group المنشورة بعد توثيقها واعتماد تفاصيلها." },
    "/updates": { title: "المستجدات وأخبار DMC Group", description: "آخر أخبار DMC Group وإعلاناتها ومشاريعها ومقالاتها وفرص العمل المتاحة." },
    "/contact": { title: "اتصل بنا واطلب عرض سعر | DMC Group", description: "تواصل مع DMC Group لمناقشة خدمات التنظيف والبناء والتهيئة والصيانة وطلب عرض سعر لمشروعك." },
    "/services/cleaning": { title: "تنظيف الفنادق والمباني | DMC Group", description: "تنظيف غرف الفنادق والحمامات والممرات والمكاتب والمساحات المشتركة، مع برامج دورية وتنظيف بعد البناء." },
    "/services/construction": { title: "البناء والترميم والتهيئة | DMC Group", description: "أعمال البناء والترميم وإصلاح الجدران والأسقف والتهيئة الداخلية والدهان والتشطيبات وفق نطاق المشروع." },
    "/services/maintenance": { title: "الصيانة التقنية للمباني | DMC Group", description: "متابعة مرافق المباني والصيانة الوقائية وإصلاح الأعطال الكهربائية وأعمال السباكة ضمن نطاق العمل." },
    "/services/real-estate": { title: "الخدمات العقارية | DMC Group", description: "خدمات تهيئة العقارات وتجديدها ومتابعة المرافق والمشاركة في مشاريع التطوير العقاري." }
  },
  fr: {
    "/": { title: "DMC Group | Nettoyage, construction et maintenance", description: "Nettoyage d'hôtels et de bâtiments, construction et aménagement, maintenance technique et services immobiliers en Algérie." },
    "/about": { title: "À propos | DMC Group", description: "Découvrez les domaines d'intervention de DMC Group : nettoyage, construction, aménagement, maintenance technique et services immobiliers." },
    "/services": { title: "Services | DMC Group", description: "Découvrez nos prestations de nettoyage, construction, rénovation, aménagement intérieur, maintenance technique et services immobiliers." },
    "/gallery": { title: "Galerie | DMC Group", description: "Galerie DMC Group : photos des services, sites et projets documentés et autorisés à la publication." },
    "/sectors": { title: "Secteurs | DMC Group", description: "Prestations DMC Group pour les hôtels, bâtiments résidentiels et commerciaux, gestionnaires immobiliers et projets." },
    "/projects": { title: "Projets | DMC Group", description: "Découvrez les projets et réalisations de DMC Group publiés après documentation et validation des informations." },
    "/updates": { title: "Actualités et annonces | DMC Group", description: "Les actualités, annonces, projets, articles et offres d’emploi de DMC Group." },
    "/contact": { title: "Contact et demande de devis | DMC Group", description: "Contactez DMC Group pour discuter de vos besoins en nettoyage, construction, aménagement, maintenance et services immobiliers." },
    "/services/cleaning": { title: "Nettoyage d'hôtels et de bâtiments | DMC Group", description: "Nettoyage des chambres, sanitaires, couloirs, bureaux et espaces communs, entretien périodique et nettoyage après chantier." },
    "/services/construction": { title: "Construction, rénovation et aménagement | DMC Group", description: "Travaux de construction, rénovation, réparation des murs et plafonds, aménagement intérieur, peinture et finitions." },
    "/services/maintenance": { title: "Maintenance technique des bâtiments | DMC Group", description: "Suivi des installations, maintenance préventive, réparations électriques et interventions de plomberie selon le périmètre convenu." },
    "/services/real-estate": { title: "Services immobiliers | DMC Group", description: "Prestations d'aménagement et de rénovation immobilière, suivi des installations et participation aux projets de développement." }
  }
} as const;

const routeNames: Record<string, { ar: string; fr: string }> = {
  about: { ar: "من نحن", fr: "À propos" }, services: { ar: "الخدمات", fr: "Services" },
  gallery: { ar: "معرض الصور", fr: "Galerie" }, sectors: { ar: "القطاعات", fr: "Secteurs" },
  projects: { ar: "المشاريع", fr: "Projets" }, updates: { ar: "المستجدات", fr: "Actualités" }, contact: { ar: "اتصل بنا", fr: "Contact" }
};

export function getPageSEO({ lang, path, services }: SEOInput) {
  const normalizedPath = path.replace(/\/$/, "") || "/";
  const localized = (language: Language) => `${siteUrl}/${language}${normalizedPath === "/" ? "" : normalizedPath}`;
  const url = localized(lang);
  const entry = copy[lang][normalizedPath as keyof typeof copy[typeof lang]] || copy[lang]["/"];
  const serviceId = normalizedPath.startsWith("/services/") ? normalizedPath.split("/")[2] : undefined;
  const service = services.find((item) => item.id === serviceId);
  const title = service ? `${service.title} | DMC Group` : entry.title;
  const description = service ? service.summary.slice(0, 155) : entry.description;
  const organization = {
    "@type": "Organization", "@id": `${siteUrl}/#organization`, name: brand, url: siteUrl,
    logo: { "@type": "ImageObject", url: `${siteUrl}/assets/dmc-logo-mark-navy.svg` },
    description: lang === "ar" ? "خدمات تنظيف المباني والبناء والتهيئة والصيانة التقنية والخدمات العقارية." : "Nettoyage de bâtiments, construction, aménagement, maintenance technique et services immobiliers."
  };
  const segments = normalizedPath.split("/").filter(Boolean);
  const languageCode = lang === "ar" ? "ar-DZ" : "fr-DZ";
  const organizationId = `${siteUrl}/#organization`;
  const websiteId = `${siteUrl}/#website`;
  const webpageId = `${url}#webpage`;
  const breadcrumbId = `${url}#breadcrumb`;
  const crumbs = [{ name: lang === "ar" ? "الرئيسية" : "Accueil", url: localized(lang) }];
  if (segments[0] === "services") crumbs.push({ name: lang === "ar" ? "الخدمات" : "Services", url: localized(lang) + "/services" });
  const graph: object[] = [
    organization,
    { "@type": "WebSite", "@id": websiteId, url: siteUrl, name: brand, inLanguage: ["ar-DZ", "fr-DZ"], publisher: { "@id": organizationId } },
    {
      "@type": "WebPage", "@id": webpageId, url, name: title, description, inLanguage: languageCode,
      isPartOf: { "@id": websiteId }, about: { "@id": organizationId }, publisher: { "@id": organizationId },
      ...(service ? { mainEntity: { "@id": `${url}#service` } } : {}),
      ...(segments.length ? { breadcrumb: { "@id": breadcrumbId } } : {})
    }
  ];
  if (service) {
    graph.push({ "@type": "Service", "@id": `${url}#service`, name: service.title, serviceType: service.title, description: service.summary, provider: { "@id": organizationId }, url });
    crumbs.push({ name: service.title, url });
  } else if (segments.length && segments[0] !== "services") {
    const item = routeNames[segments[0]];
    if (item) crumbs.push({ name: item[lang], url });
  }
  if (segments.length) graph.push({ "@type": "BreadcrumbList", "@id": breadcrumbId, itemListElement: crumbs.map((crumb, index) => ({ "@type": "ListItem", position: index + 1, name: crumb.name, item: crumb.url })) });
  return {
    lang, dir: lang === "ar" ? "rtl" : "ltr", title, description, url, socialImage,
    socialImageAlt: lang === "ar" ? "DMC Group — خدمات المباني والتنظيف والصيانة" : "DMC Group — services aux bâtiments, nettoyage et maintenance",
    alternateLocale: lang === "ar" ? "fr_DZ" : "ar_DZ",
    alternates: [{ lang: "ar-DZ", url: localized("ar") }, { lang: "fr-DZ", url: localized("fr") }, { lang: "x-default", url: localized("fr") }],
    structuredData: { "@context": "https://schema.org", "@graph": graph }
  };
}

function setMeta(name: string, value: string, attribute: "name" | "property" = "name") {
  let element = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${name}"]`);
  if (!element) { element = document.createElement("meta"); element.setAttribute(attribute, name); document.head.appendChild(element); }
  element.content = value;
}
function setLink(rel: string, href: string, hreflang?: string) {
  const selector = hreflang ? `link[rel="${rel}"][hreflang="${hreflang}"]` : `link[rel="${rel}"]`;
  let element = document.head.querySelector<HTMLLinkElement>(selector);
  if (!element) { element = document.createElement("link"); element.rel = rel; if (hreflang) element.hreflang = hreflang; document.head.appendChild(element); }
  element.href = href;
}
export function applyPageSEO(input: SEOInput) {
  const seo = getPageSEO(input);
  document.title = seo.title;
  document.documentElement.lang = seo.lang;
  document.documentElement.dir = seo.dir;
  setMeta("description", seo.description);
  setMeta("robots", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  setMeta("googlebot", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  setMeta("theme-color", "#101f35");
  setMeta("og:type", "website", "property");
  setMeta("og:site_name", brand, "property");
  setMeta("og:title", seo.title, "property");
  setMeta("og:description", seo.description, "property");
  setMeta("og:url", seo.url, "property");
  setMeta("og:image", seo.socialImage, "property");
  setMeta("og:image:type", "image/png", "property");
  setMeta("og:image:secure_url", seo.socialImage, "property");
  setMeta("og:image:width", "1200", "property");
  setMeta("og:image:height", "630", "property");
  setMeta("og:image:alt", seo.socialImageAlt, "property");
  setMeta("og:locale", seo.lang === "ar" ? "ar_DZ" : "fr_DZ", "property");
  setMeta("og:locale:alternate", seo.alternateLocale, "property");
  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:title", seo.title);
  setMeta("twitter:description", seo.description);
  setMeta("twitter:image", seo.socialImage);
  setMeta("twitter:image:alt", seo.socialImageAlt);
  setLink("canonical", seo.url);
  seo.alternates.forEach((item) => setLink("alternate", item.url, item.lang));
  let script = document.getElementById("dmc-structured-data") as HTMLScriptElement | null;
  if (!script) { script = document.createElement("script"); script.id = "dmc-structured-data"; script.type = "application/ld+json"; document.head.appendChild(script); }
  script.textContent = JSON.stringify(seo.structuredData);
}


export function getContentSEO(item: SiteContent, lang: Language) {
  const path = "/updates/" + encodeURIComponent(item.slug);
  const url = siteUrl + "/" + lang + path;
  const localizedTitle = lang === "ar" ? item.titleAr || item.titleFr : item.titleFr || item.titleAr;
  const localizedSummary = lang === "ar" ? item.summaryAr || item.summaryFr : item.summaryFr || item.summaryAr;
  const localizedAuthor = lang === "ar" ? item.authorAr || item.authorFr : item.authorFr || item.authorAr;
  const title = (lang === "ar" ? item.seoTitleAr : item.seoTitleFr) ||
    (localizedTitle ? localizedTitle + " | DMC Group" : "DMC Group");
  const description = ((lang === "ar" ? item.seoDescriptionAr : item.seoDescriptionFr) ||
    localizedSummary || localizedTitle).slice(0, 170);
  const image = item.coverImageUrl || socialImage;
  const imageAlt = (lang === "ar" ? item.coverImageAltAr || item.coverImageAltFr : item.coverImageAltFr || item.coverImageAltAr) || title;
  const author = localizedAuthor;
  const structuredData = {
    "@context": "https://schema.org",
    "@type": item.contentType === "job" ? "JobPosting" : item.contentType === "news" ? "NewsArticle" : "Article",
    headline: localizedTitle,
    description,
    image,
    datePublished: item.publishedAt || undefined,
    inLanguage: lang === "ar" ? "ar-DZ" : "fr-DZ",
    author: author ? { "@type": "Person", name: author } : { "@type": "Organization", name: brand },
    publisher: { "@type": "Organization", name: brand, logo: { "@type": "ImageObject", url: siteUrl + "/assets/dmc-logo-mark-navy.svg" } },
    mainEntityOfPage: url,
  };
  return {
    title, description, url, image, imageAlt,
    alternates: [
      { lang: "ar-DZ", url: siteUrl + "/ar" + path },
      { lang: "fr-DZ", url: siteUrl + "/fr" + path },
      { lang: "x-default", url: siteUrl + "/fr" + path },
    ],
    structuredData,
  };
}

export function applyContentSEO(item: SiteContent, lang: Language) {
  const seo = getContentSEO(item, lang);
  document.title = seo.title;
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  setMeta("description", seo.description);
  setMeta("robots", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  setMeta("googlebot", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1");
  setMeta("og:type", "article", "property");
  setMeta("og:site_name", brand, "property");
  setMeta("og:title", seo.title, "property");
  setMeta("og:description", seo.description, "property");
  setMeta("og:url", seo.url, "property");
  setMeta("og:image", seo.image, "property");
  setMeta("og:image:secure_url", seo.image, "property");
  setMeta("og:image:alt", seo.imageAlt, "property");
  setMeta("og:locale", lang === "ar" ? "ar_DZ" : "fr_DZ", "property");
  setMeta("og:locale:alternate", lang === "ar" ? "fr_DZ" : "ar_DZ", "property");
  setMeta("twitter:card", "summary_large_image");
  setMeta("twitter:title", seo.title);
  setMeta("twitter:description", seo.description);
  setMeta("twitter:image", seo.image);
  setMeta("twitter:image:alt", seo.imageAlt);
  setLink("canonical", seo.url);
  seo.alternates.forEach((alternate) => setLink("alternate", alternate.url, alternate.lang));

  let script = document.getElementById("dmc-structured-data") as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement("script");
    script.id = "dmc-structured-data";
    script.type = "application/ld+json";
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(seo.structuredData);
}

export function applyContentUnavailableSEO(lang: Language) {
  document.title = lang === "ar" ? "المحتوى غير متاح | DMC Group" : "Contenu indisponible | DMC Group";
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  setMeta("robots", "noindex,nofollow");
  setMeta("googlebot", "noindex,nofollow");
  setMeta("description", lang === "ar"
    ? "هذا المحتوى غير منشور أو لم يعد متاحاً."
    : "Ce contenu n'est pas publié ou n'est plus disponible.");
  document.head.querySelectorAll('link[rel="canonical"], link[rel="alternate"]').forEach((element) => element.remove());
  document.getElementById("dmc-structured-data")?.remove();
}
