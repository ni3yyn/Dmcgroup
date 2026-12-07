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
for (const asset of ["public/assets/dmc-social-card.svg","public/assets/dmc-group-mark.png"]) if (!existsSync(join(root, asset))) throw new Error(`Missing SEO asset: ${asset}`);
for (const route of routes) {
  const file = join(root, "dist", route.slice(1), "index.html");
  if (!existsSync(file)) throw new Error(`Missing prerendered route: ${route}`);
  const html = readFileSync(file, "utf8");
  const lang = route.startsWith("/fr") ? "fr" : "ar";
  if (!html.includes(`<html lang="${lang}"`)) throw new Error(`Incorrect document language: ${route}`);
  if (!html.includes('id="root">') || !html.includes("<h1")) throw new Error(`Missing server-rendered page content: ${route}`);
  if (!html.includes(`rel="canonical" href="${siteUrl}${route}"`)) throw new Error(`Missing or incorrect canonical: ${route}`);
  if (!html.includes('hreflang="ar-DZ"') || !html.includes('hreflang="fr-DZ"') || !html.includes('hreflang="x-default"')) throw new Error(`Missing language alternates: ${route}`);
  if (!html.includes('type="application/ld+json"') || !html.includes('"@type":"Organization"')) throw new Error(`Missing structured data: ${route}`);
  if (!html.includes('property="og:title"') || !html.includes('name="twitter:card"')) throw new Error(`Missing social metadata: ${route}`);
  if (route.endsWith("/ar") || route.endsWith("/fr")) { if (!html.includes('rel="preload" as="image"')) throw new Error(`Missing critical hero image preload: ${route}`); }
  else if (html.includes('rel="preload" as="image"')) throw new Error(`Non-critical hero image preloaded on inner route: ${route}`);
}
console.log(`Production SEO checks passed: ${routes.length} prerendered routes, deployment-specific canonical/hreflang, JSON-LD, sitemap, robots and social assets.`);
