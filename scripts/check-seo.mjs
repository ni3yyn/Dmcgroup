import { readFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const rootHtml = readFileSync(join(root, "dist/index.html"), "utf8");
const entryScript = rootHtml.match(/<script[^>]+src="([^"]+\\.js)"/i)?.[1];
if (!entryScript) throw new Error("Could not determine the built Vite entry asset.");
const entryPath = new URL(entryScript, "https://placeholder.invalid").pathname;
const basePath = entryPath.replace(/\\/assets\\/[^/]+\\.js$/, "").replace(/\\/$/, "");
const siteOrigin = (process.env.VITE_SITE_URL || "https://ni3yyn.github.io").replace(/\\/+$/, "");
const siteUrl = `${siteOrigin}${basePath}`;
const sitemap = readFileSync(join(root, "dist/sitemap.xml"), "utf8");
const robots = readFileSync(join(root, "dist/robots.txt"), "utf8");
const routes = ["/ar","/ar/about","/ar/services","/ar/services/cleaning","/ar/services/construction","/ar/services/maintenance","/ar/services/real-estate","/ar/gallery","/ar/sectors","/ar/projects","/ar/contact","/fr","/fr/about","/fr/services","/fr/services/cleaning","/fr/services/construction","/fr/services/maintenance","/fr/services/real-estate","/fr/gallery","/fr/sectors","/fr/projects","/fr/contact"];
const missing = routes.filter((route) => !sitemap.includes(`${siteUrl}${route}</loc>`));
if (missing.length) throw new Error(`Missing sitemap URLs: ${missing.join(", ")}`);
if (!robots.includes(`Sitemap: ${siteUrl}/sitemap.xml`)) throw new Error("robots.txt does not reference the sitemap");

for (const asset of [
  "public/favicon.svg",
  "public/favicon-48.png",
  "public/apple-touch-icon.png",
  "public/assets/dmc-social-card.png",
  "public/assets/dmc-group-mark.png"
]) {
  if (!existsSync(join(root, asset))) throw new Error(`Missing SEO asset: ${asset}`);
}

const schemaScriptStart = '<script id="dmc-structured-data" type="application/ld+json">';
for (const route of routes) {
  const file = join(root, "dist", route.slice(1), "index.html");
  if (!existsSync(file)) throw new Error(`Missing prerendered route: ${route}`);
  const html = readFileSync(file, "utf8");
  const lang = route.startsWith("/fr") ? "fr" : "ar";

  if (!html.includes(`<html lang="${lang}"`)) throw new Error(`Incorrect document language: ${route}`);
  if (!html.includes('id="root">') || !html.includes("<h1")) throw new Error(`Missing server-rendered page content: ${route}`);
  if (!html.includes(`rel="canonical" href="${siteUrl}${route}"`)) throw new Error(`Missing or incorrect canonical: ${route}`);
  if (!html.includes(`href="${basePath}/favicon.svg"`) ||
      !html.includes(`href="${basePath}/favicon-48.png"`) ||
      !html.includes(`href="${basePath}/apple-touch-icon.png"`)) {
    throw new Error(`Missing favicon links: ${route}`);
  }
  if (!html.includes('hreflang="ar-DZ"') || !html.includes('hreflang="fr-DZ"') || !html.includes('hreflang="x-default"')) {
    throw new Error(`Missing language alternates: ${route}`);
  }
  if (!html.includes('property="og:title"') || !html.includes('name="twitter:card"')) {
    throw new Error(`Missing social metadata: ${route}`);
  }
  if (!html.includes(`property="og:image" content="${siteUrl}/assets/dmc-social-card.png"`) ||
      !html.includes('property="og:image:type" content="image/png"') ||
      !html.includes('name="twitter:image:alt"')) {
    throw new Error(`Missing or inconsistent social image metadata: ${route}`);
  }

  const schemaStart = html.indexOf(schemaScriptStart);
  const schemaEnd = schemaStart < 0 ? -1 : html.indexOf("</script>", schemaStart + schemaScriptStart.length);
  if (schemaStart < 0 || schemaEnd < 0) throw new Error(`Missing JSON-LD script: ${route}`);
  let document;
  try {
    document = JSON.parse(html.slice(schemaStart + schemaScriptStart.length, schemaEnd));
  } catch (error) {
    throw new Error(`Invalid JSON-LD on ${route}: ${error.message}`);
  }

  const graph = Array.isArray(document["@graph"]) ? document["@graph"] : [];
  const hasType = (type) => graph.some((node) => {
    const types = Array.isArray(node["@type"]) ? node["@type"] : [node["@type"]];
    return types.includes(type);
  });
  if (!hasType("Organization") || !hasType("WebSite") || !hasType("WebPage")) {
    throw new Error(`Missing Organization, WebSite, or WebPage schema: ${route}`);
  }
  if (route.includes("/services/") && !hasType("Service")) throw new Error(`Missing Service schema: ${route}`);
  if (route !== "/ar" && route !== "/fr" && !hasType("BreadcrumbList")) {
    throw new Error(`Missing breadcrumb schema: ${route}`);
  }

  if (route === "/ar" || route === "/fr") {
    if (!html.includes('rel="preload" as="image"')) throw new Error(`Missing critical hero image preload: ${route}`);
  } else if (html.includes('rel="preload" as="image"')) {
    throw new Error(`Non-critical hero image preloaded on inner route: ${route}`);
  }
}
console.log(`Production SEO checks passed: ${routes.length} localized routes, favicon set, canonical/hreflang, PNG social metadata, Organization/WebSite/WebPage/Service/Breadcrumb JSON-LD, sitemap and robots.`);
