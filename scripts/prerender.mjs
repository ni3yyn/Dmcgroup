import { createServer } from "vite";
import React from "react";
import { renderToString } from "react-dom/server";
import { StaticRouter } from "react-router-dom/server.js";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const root = process.cwd();
const routes = [
  "/ar", "/ar/about", "/ar/services", "/ar/services/cleaning", "/ar/services/construction",
  "/ar/services/maintenance", "/ar/services/real-estate", "/ar/gallery", "/ar/sectors",
  "/ar/projects", "/ar/updates", "/ar/contact",
  "/fr", "/fr/about", "/fr/services", "/fr/services/cleaning", "/fr/services/construction",
  "/fr/services/maintenance", "/fr/services/real-estate", "/fr/gallery", "/fr/sectors",
  "/fr/projects", "/fr/updates", "/fr/contact"
];

const mode = process.argv.includes("--firebase") ? "firebase" : "production";
const server = await createServer({ configFile: join(root, "vite.config.ts"), mode, server: { middlewareMode: true }, appType: "custom" });
try {
  const [{ default: App }, { content }, { getPageSEO }] = await Promise.all([
    server.ssrLoadModule("/src/App.tsx"),
    server.ssrLoadModule("/src/content.ts"),
    server.ssrLoadModule("/src/seo.ts")
  ]);
  const template = await readFile(join(root, "dist/index.html"), "utf8");
  const entryScript = template.match(/<script[^>]+src="([^"]+\.js)"/i)?.[1];
  if (!entryScript) throw new Error("Could not determine the built Vite entry asset.");
  const entryPath = new URL(entryScript, "https://placeholder.invalid").pathname;
  const basePath = entryPath.replace(/\/assets\/[^/]+\.js$/, "").replace(/\/$/, "");
  const defaultSiteOrigin = mode === "firebase" ? "https://dmcgroupe.com" : "https://ni3yyn.github.io";
  const configuredSiteOrigin = process.env.VITE_SITE_URL?.replace(/\/+$/, "");
  const siteUrl = configuredSiteOrigin || `${defaultSiteOrigin}${basePath}`;
  const esc = (value) => String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
  const headMarkup = (seo) => {
    const meta = (name, value, property = false) => `<meta ${property ? "property" : "name"}="${esc(name)}" content="${esc(value)}">`;
    const links = seo.alternates.map((item) => `<link rel="alternate" hreflang="${esc(item.lang)}" href="${esc(item.url)}">`).join("");
    const graph = JSON.stringify(seo.structuredData).replace(/</g, "\\u003c");
    const canonical = `<link rel="canonical" href="${esc(seo.url)}">`;
    return [
      `<title>${esc(seo.title)}</title>`, canonical, links, meta("description", seo.description),
      meta("robots", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"),
      meta("googlebot", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"),
      meta("theme-color", "#101f35"), meta("og:type", "website", true), meta("og:site_name", "DMC Group", true),
      meta("og:title", seo.title, true), meta("og:description", seo.description, true), meta("og:url", seo.url, true),
      meta("og:image", seo.socialImage, true), meta("og:image:secure_url", seo.socialImage, true), meta("og:image:type", "image/png", true),
      meta("og:image:width", "1200", true), meta("og:image:height", "630", true), meta("og:image:alt", seo.socialImageAlt, true),
      meta("og:locale", seo.lang === "ar" ? "ar_DZ" : "fr_DZ", true), meta("og:locale:alternate", seo.alternateLocale, true),
      meta("twitter:card", "summary_large_image"), meta("twitter:title", seo.title), meta("twitter:description", seo.description),
      meta("twitter:image", seo.socialImage), meta("twitter:image:alt", seo.socialImageAlt),      `<script id="dmc-structured-data" type="application/ld+json">${graph}</script>`
    ].join("");
  };
  for (const route of routes) {
    const lang = route.startsWith("/fr") ? "fr" : "ar";
    const pagePath = route.replace(/^\/(?:ar|fr)(?=\/|$)/, "") || "/";
    const appHtml = renderToString(React.createElement(StaticRouter, { location: route }, React.createElement(App)));
    const seo = getPageSEO({ lang, path: pagePath, services: content[lang].services });
    const html = template
      .replace(/<html[^>]*>/i, `<html lang="${seo.lang}" dir="${seo.dir}">`)
      .replace(/<title>[\s\S]*?<\/title>/i, "")
      .replace(/<meta\s+(?:name|property)="(?:description|robots|googlebot|theme-color|og:[^"]+|twitter:[^"]+)"[^>]*>/gi, "")
      .replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>/gi, "")
      .replace(/<link\s+rel="preload" as="image" href="[^"]+"[^>]*>/gi, pagePath === "/" ? "$&" : "")
      .replace("</head>", headMarkup(seo) + "</head>")
      .replace('<div id="root"></div>', `<div id="root">${appHtml}</div>`);
    const output = join(root, "dist", route.slice(1), "index.html");
    await mkdir(dirname(output), { recursive: true });
    await writeFile(output, html);
    console.log(`Prerendered ${route}`);
  }
  // Give the private admin app a dedicated HTML entry point. The public root
  // intentionally redirects to /ar, so it must never be used as the admin fallback.
  const adminHtml = template
    .replace(/<html[^>]*>/i, '<html lang="ar" dir="rtl">')
    .replace(/<title>[\s\S]*?<\/title>/i, '<title>DMC Group | Admin</title>')
    .replace(/<meta\s+(?:name|property)="(?:description|robots|googlebot|theme-color|og:[^"]+|twitter:[^"]+)"[^>]*>/gi, '')
    .replace(/<link\s+rel="preload" as="image"[^>]*>/gi, '')
    .replace('</head>', '<meta name="robots" content="noindex,nofollow,noarchive"><meta name="googlebot" content="noindex,nofollow,noarchive"></head>');
  const adminOutput = join(root, "dist", "admin", "index.html");
  await mkdir(dirname(adminOutput), { recursive: true });
  await writeFile(adminOutput, adminHtml);
  console.log("Generated dedicated /admin application entry point");

  const redirectTarget = `${basePath}/ar`;
  const rootHtml = template.replace(/<link rel="preload" as="image"[^>]*>/gi, "").replace('<div id="root"></div>', `<div id="root"></div><script>location.replace("${redirectTarget}" + location.search + location.hash)</script>`);
  await writeFile(join(root, "dist/index.html"), rootHtml);

  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...routes.map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`),
    '</urlset>',
    ''
  ].join("\n");
  await writeFile(join(root, "dist/sitemap.xml"), sitemap);
  await writeFile(join(root, "dist/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
} finally {
  await server.close();
}
