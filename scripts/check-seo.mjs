import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const rootHtml = readFileSync(join(root, "dist/index.html"), "utf8");

const firebaseConfig = JSON.parse(readFileSync(join(root, "firebase.json"), "utf8"));
const rootRedirect = firebaseConfig.hosting?.redirects?.find((item) => item.source === "/");
if (!rootRedirect || rootRedirect.destination !== "/fr" || rootRedirect.type !== 301) {
  throw new Error("The canonical root URL must permanently redirect to /fr.");
}
if (!rootHtml.includes('<html lang="fr" dir="ltr">')) {
  throw new Error("The root HTML fallback must use French language and left-to-right direction.");
}

// Read the Vite entry script without a regular expression so this check is
// independent of escaping differences between generated source and JS regexes.
const scriptTagStart = rootHtml.indexOf("<script");
const scriptTagEnd = rootHtml.indexOf(">", scriptTagStart);
if (scriptTagStart < 0 || scriptTagEnd < 0) throw new Error("Could not locate the built entry script.");
const scriptTag = rootHtml.slice(scriptTagStart, scriptTagEnd + 1);
const srcAttribute = 'src="';
const srcStart = scriptTag.indexOf(srcAttribute);
if (srcStart < 0) throw new Error("Could not determine the built Vite entry asset.");
const valueStart = srcStart + srcAttribute.length;
const valueEnd = scriptTag.indexOf('"', valueStart);
if (valueEnd < 0) throw new Error("Could not parse the built Vite entry asset URL.");
const entryScript = scriptTag.slice(valueStart, valueEnd);
const entryPath = new URL(entryScript, "https://placeholder.invalid").pathname;
const assetMarker = "/assets/";
const assetIndex = entryPath.lastIndexOf(assetMarker);
const basePath = assetIndex >= 0 ? entryPath.slice(0, assetIndex) : "";
const trimTrailingSlashes = (value) => {
  while (value.endsWith("/")) value = value.slice(0, -1);
  return value;
};
const defaultSiteOrigin = basePath ? "https://ni3yyn.github.io" : "https://dmcgroupe.com";
const configuredSiteOrigin = process.env.VITE_SITE_URL?.trim();
const siteUrl = configuredSiteOrigin
  ? trimTrailingSlashes(configuredSiteOrigin)
  : trimTrailingSlashes(defaultSiteOrigin) + basePath;

const sitemap = readFileSync(join(root, "dist/sitemap.xml"), "utf8");
const robots = readFileSync(join(root, "dist/robots.txt"), "utf8");
const routes = [
  "/ar","/ar/about","/ar/services","/ar/services/cleaning","/ar/services/construction",
  "/ar/services/maintenance","/ar/services/real-estate","/ar/gallery","/ar/sectors",
  "/ar/projects","/ar/updates","/ar/contact","/fr","/fr/about","/fr/services","/fr/services/cleaning",
  "/fr/services/construction","/fr/services/maintenance","/fr/services/real-estate",
  "/fr/gallery","/fr/sectors","/fr/projects","/fr/updates","/fr/contact"
];

const missing = routes.filter((route) => !sitemap.includes(siteUrl + route + "</loc>"));
if (missing.length) throw new Error("Missing sitemap URLs: " + missing.join(", "));
if (!robots.includes("Sitemap: " + siteUrl + "/sitemap.xml")) {
  throw new Error("robots.txt does not reference the sitemap");
}

function assertIndexable(html, location) {
  const robotsTags = [...html.matchAll(/<meta\s+name="(?:robots|googlebot)"[^>]*>/gi)].map(([tag]) => tag);
  if (robotsTags.length < 2) throw new Error("Missing robots/googlebot index directives: " + location);
  for (const tag of robotsTags) {
    const content = tag.match(/content="([^"]*)"/i)?.[1]?.toLowerCase() || "";
    if (!content.includes("index") || content.includes("noindex") || content.includes("none")) {
      throw new Error("Public page is not indexable (" + tag + "): " + location);
    }
  }
}
assertIndexable(rootHtml, "/");

const requiredAssets = [
  "public/favicon.svg",
  "public/favicon-48.png",
  "public/apple-touch-icon.png",
  "public/assets/dmc-social-card.svg",
  "public/assets/dmc-logo-horizontal-white.svg",
  "public/assets/dmc-logo-horizontal-navy.svg",
  "public/assets/dmc-logo-mark-white.svg",
  "public/assets/dmc-logo-mark-navy.svg"
];
for (const asset of requiredAssets) {
  if (!existsSync(join(root, asset))) throw new Error("Missing SEO asset: " + asset);
}

const brandMarkSvg = readFileSync(join(root, "public/assets/dmc-logo-mark-navy.svg"), "utf8");
const faviconSvg = readFileSync(join(root, "public/favicon.svg"), "utf8");
const requiredMarkFragments = [
  'viewBox="-6 -6 220.0 198"',
  'fill="#0B1A33"',
  'url(#golds3)',
  'clipPath id="us3"',
  'clipPath id="ls3"'
];
if (requiredMarkFragments.some((fragment) => !brandMarkSvg.includes(fragment)) ||
    requiredMarkFragments.some((fragment) => !faviconSvg.includes(fragment))) {
  throw new Error("The site favicon must reuse the supplied DMC symbol artwork and its gold detail.");
}
function verifyTransparentPng(path, expectedSize) {
  const png = readFileSync(join(root, path));
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  if (!png.subarray(0, 8).equals(signature) ||
      png.readUInt32BE(16) !== expectedSize ||
      png.readUInt32BE(20) !== expectedSize ||
      png[25] !== 6) {
    throw new Error("Invalid transparent " + expectedSize + "px PNG favicon: " + path);
  }
}
verifyTransparentPng("public/favicon-48.png", 48);
verifyTransparentPng("public/apple-touch-icon.png", 180);

const schemaScriptStart = '<script id="dmc-structured-data" type="application/ld+json">';
for (const route of routes) {
  const file = join(root, "dist", route.slice(1), "index.html");
  if (!existsSync(file)) throw new Error("Missing prerendered route: " + route);
  const html = readFileSync(file, "utf8");
  const lang = route.startsWith("/fr") ? "fr" : "ar";

  if (!html.includes('<html lang="' + lang + '"')) throw new Error("Incorrect document language: " + route);
  if (!html.includes('id="root">') || !html.includes("<h1")) throw new Error("Missing server-rendered page content: " + route);
  if (!html.includes('rel="canonical" href="' + siteUrl + route + '"')) throw new Error("Missing or incorrect canonical: " + route);
  assertIndexable(html, route);
  if (html.includes('content="noindex')) throw new Error("Public page contains a noindex directive: " + route);
  if (!html.includes('href="' + basePath + '/favicon.svg"') ||
      !html.includes('href="' + basePath + '/favicon-48.png"') ||
      !html.includes('href="' + basePath + '/apple-touch-icon.png"')) {
    throw new Error("Missing favicon links: " + route);
  }
  if (!html.includes('hreflang="ar-DZ"') || !html.includes('hreflang="fr-DZ"') || !html.includes('hreflang="x-default"')) {
    throw new Error("Missing language alternates: " + route);
  }
  const frenchDefaultRoute = route.replace(/^\/(?:ar|fr)(?=\/|$)/, "/fr");
  if (!html.includes('hreflang="x-default" href="' + siteUrl + frenchDefaultRoute + '"')) {
    throw new Error("x-default must point to the French equivalent: " + route);
  }
  if (!html.includes('property="og:title"') || !html.includes('name="twitter:card"')) {
    throw new Error("Missing social metadata: " + route);
  }
  if (!html.includes('property="og:image" content="' + siteUrl + '/assets/dmc-social-card.svg"') ||
      !html.includes('name="twitter:image:alt"')) {
    throw new Error("Missing or inconsistent social image metadata: " + route);
  }

  const schemaStart = html.indexOf(schemaScriptStart);
  const schemaEnd = schemaStart < 0 ? -1 : html.indexOf("</script>", schemaStart + schemaScriptStart.length);
  if (schemaStart < 0 || schemaEnd < 0) throw new Error("Missing JSON-LD script: " + route);

  let schemaDocument;
  try {
    schemaDocument = JSON.parse(html.slice(schemaStart + schemaScriptStart.length, schemaEnd));
  } catch (error) {
    throw new Error("Invalid JSON-LD on " + route + ": " + error.message);
  }

  const graph = Array.isArray(schemaDocument["@graph"]) ? schemaDocument["@graph"] : [];
  const hasType = (type) => graph.some((node) => {
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    return types.includes(type);
  });
  if (!hasType("Organization") || !hasType("WebSite") || !hasType("WebPage")) {
    throw new Error("Missing Organization, WebSite, or WebPage schema: " + route);
  }
  if (route.includes("/services/") && !hasType("Service")) throw new Error("Missing Service schema: " + route);
  if (route !== "/ar" && route !== "/fr" && !hasType("BreadcrumbList")) {
    throw new Error("Missing breadcrumb schema: " + route);
  }

  if (route === "/ar" || route === "/fr") {
    if (!html.includes('rel="preload" as="image"')) throw new Error("Missing critical hero image preload: " + route);
  } else if (html.includes('rel="preload" as="image"')) {
    throw new Error("Non-critical hero image preloaded on inner route: " + route);
  }
}

const adminHtml = readFileSync(join(root, "dist/admin/index.html"), "utf8");
if (!adminHtml.includes('content="noindex,nofollow,noarchive"')) {
  throw new Error("The private /admin app must remain excluded from search indexing.");
}

console.log("Production SEO checks passed: " + routes.length + " localized, indexable routes; private admin noindex; canonical/hreflang; JSON-LD, sitemap and robots.");
