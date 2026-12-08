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

function decodeFirestoreValue(value) {
  if (Object.hasOwn(value, "stringValue")) return value.stringValue;
  if (Object.hasOwn(value, "booleanValue")) return value.booleanValue;
  if (Object.hasOwn(value, "integerValue")) return Number(value.integerValue);
  if (Object.hasOwn(value, "doubleValue")) return value.doubleValue;
  if (Object.hasOwn(value, "timestampValue")) return value.timestampValue;
  if (Object.hasOwn(value, "nullValue")) return null;
  if (Object.hasOwn(value, "referenceValue")) return value.referenceValue;
  if (Object.hasOwn(value, "bytesValue")) return value.bytesValue;
  if (Object.hasOwn(value, "geoPointValue")) return value.geoPointValue;
  if (value.arrayValue) return (value.arrayValue.values || []).map(decodeFirestoreValue);
  if (value.mapValue) return decodeFirestoreFields(value.mapValue.fields || {});
  return null;
}

function decodeFirestoreFields(fields) {
  return Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, decodeFirestoreValue(value)]));
}

async function loadPublishedCollection(projectId, apiKey, collectionId) {
  const endpoint = new URL(
    "https://firestore.googleapis.com/v1/projects/" +
    encodeURIComponent(projectId) +
    "/databases/(default)/documents:runQuery"
  );
  endpoint.searchParams.set("key", apiKey);

  const documents = [];
  let cursorName = null;
  while (true) {
    const structuredQuery = {
      from: [{ collectionId }],
      where: {
        fieldFilter: {
          field: { fieldPath: "status" },
          op: "EQUAL",
          value: { stringValue: "published" },
        },
      },
      orderBy: [{ field: { fieldPath: "__name__" }, direction: "ASCENDING" }],
      limit: 100,
    };
    if (cursorName) {
      structuredQuery.startAt = {
        values: [{ referenceValue: cursorName }],
        before: false,
      };
    }

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Referer: process.env.VITE_SITE_URL || "https://dmcgroupe.com/",
      },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({ structuredQuery }),
    });
    if (!response.ok) {
      const details = (await response.text()).slice(0, 1200);
      throw new Error("Firestore published-content query failed for " + collectionId + " (" + response.status + "): " + details);
    }

    const rows = await response.json();
    if (!Array.isArray(rows)) throw new Error("Firestore returned an invalid response for " + collectionId + ".");
    const failedRow = rows.find((row) => row?.error);
    if (failedRow) {
      throw new Error("Firestore rejected a published-content query for " + collectionId + ": " +
        JSON.stringify(failedRow.error).slice(0, 1200));
    }
    const page = rows.filter((row) => row && row.document).map((row) => row.document);
    if (!page.length) break;

    const nextCursor = page[page.length - 1].name;
    if (!nextCursor || nextCursor === cursorName) {
      throw new Error("Firestore pagination did not advance while reading " + collectionId + ".");
    }
    documents.push(...page);
    if (page.length < 100) break;
    cursorName = nextCursor;
  }

  return documents;
}

function validatePublishedContent(items) {
  const today = new Date().toISOString().slice(0, 10);
  const visible = items.filter((item) =>
    item.contentType !== "job" || !item.expiresAt || item.expiresAt >= today
  );
  const slugs = new Map();
  for (const item of visible) {
    const slug = String(item.slug || "").trim();
    if (!/^[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/.test(slug)) {
      throw new Error('Published content "' + item.id + '" has an unsafe URL slug "' + slug + '". Use letters, numbers and single hyphens only.');
    }
    const normalized = slug.toLocaleLowerCase("en-US");
    const previous = slugs.get(normalized);
    if (previous) {
      throw new Error(
        'Published content has a duplicate URL slug "' + slug + '" in ' +
        previous.source + "/" + previous.id + " and " + item.source + "/" + item.id +
        ". Published slugs must be unique across all content collections."
      );
    }
    slugs.set(normalized, item);
  }
  return visible;
}

function escapeHtml(value) {
  return String(value).replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}

function articleHeadMarkup(seo, item, lang) {
  const meta = (name, value, property = false) =>
    '<meta ' + (property ? "property" : "name") + '="' + escapeHtml(name) +
    '" content="' + escapeHtml(value) + '">';
  const alternates = seo.alternates.map((alternate) =>
    '<link rel="alternate" hreflang="' + escapeHtml(alternate.lang) +
    '" href="' + escapeHtml(alternate.url) + '">'
  ).join("");
  const author = lang === "ar" ? item.authorAr : item.authorFr;
  const graph = JSON.stringify(seo.structuredData).replace(/</g, "\\u003c");
  return [
    "<title>" + escapeHtml(seo.title) + "</title>",
    '<link rel="canonical" href="' + escapeHtml(seo.url) + '">',
    alternates,
    meta("description", seo.description),
    meta("robots", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"),
    meta("googlebot", "index,follow,max-image-preview:large,max-snippet:-1,max-video-preview:-1"),
    meta("theme-color", "#101f35"),
    meta("og:type", "article", true), meta("og:site_name", "DMC Group", true),
    meta("og:title", seo.title, true), meta("og:description", seo.description, true),
    meta("og:url", seo.url, true), meta("og:image", seo.image, true),
    meta("og:image:secure_url", seo.image, true), meta("og:image:alt", seo.imageAlt, true),
    meta("og:locale", lang === "ar" ? "ar_DZ" : "fr_DZ", true),
    meta("og:locale:alternate", lang === "ar" ? "fr_DZ" : "ar_DZ", true),
    ...(item.publishedAt ? [meta("article:published_time", item.publishedAt, true)] : []),
    ...(author ? [meta("article:author", author, true)] : []),
    meta("twitter:card", "summary_large_image"), meta("twitter:title", seo.title),
    meta("twitter:description", seo.description), meta("twitter:image", seo.image),
    meta("twitter:image:alt", seo.imageAlt),
    '<script id="dmc-structured-data" type="application/ld+json">' + graph + "</script>",
  ].join("");
}

const server = await createServer({ configFile: join(root, "vite.config.ts"), mode, server: { middlewareMode: true }, appType: "custom" });
try {
  const [
    { default: App },
    { content },
    { getPageSEO, getContentSEO },
    { PreloadedContentProvider },
    { normalizeContent },
  ] = await Promise.all([
    server.ssrLoadModule("/src/App.tsx"),
    server.ssrLoadModule("/src/content.ts"),
    server.ssrLoadModule("/src/seo.ts"),
    server.ssrLoadModule("/src/lib/PrerenderedContent.tsx"),
    server.ssrLoadModule("/src/lib/publicContent.ts")
  ]);
  const template = await readFile(join(root, "dist/index.html"), "utf8");
  const entryScript = template.match(/<script[^>]+src="([^"]+\.js)"/i)?.[1];
  if (!entryScript) throw new Error("Could not determine the built Vite entry asset.");
  const entryPath = new URL(entryScript, "https://placeholder.invalid").pathname;
  const basePath = entryPath.replace(/\/assets\/[^/]+\.js$/, "").replace(/\/$/, "");
  const defaultSiteOrigin = "https://dmcgroupe.com";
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
  // Fetch the live, published CMS records and generate full HTML for every
  // current article. The Hosting application shell below handles new slugs
  // published between deployments without returning Firebase's native 404.
  const projectId = process.env.VITE_FIREBASE_PROJECT_ID?.trim();
  const apiKey = process.env.VITE_FIREBASE_API_KEY?.trim();
  let publishedContent = [];
  if (projectId && apiKey) {
    const [contentDocuments, projectDocuments] = await Promise.all([
      loadPublishedCollection(projectId, apiKey, "content"),
      loadPublishedCollection(projectId, apiKey, "projects")
    ]);
    const decoded = [
      ...contentDocuments.map((document) =>
        normalizeContent(document.name.split("/").at(-1), decodeFirestoreFields(document.fields || {}), "content")
      ),
      ...projectDocuments.map((document) =>
        normalizeContent(document.name.split("/").at(-1), decodeFirestoreFields(document.fields || {}), "projects")
      )
    ];
    publishedContent = validatePublishedContent(decoded);
    console.log("Loaded " + publishedContent.length + " published CMS records for article prerendering.");
  } else if (mode === "firebase") {
    throw new Error("Firebase prerendering requires VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY to generate published article pages.");
  } else {
    console.warn("Firebase Web App variables are unavailable; article routes will use the safe Hosting application fallback.");
  }

  const articleRoutes = [];
  for (const item of publishedContent) {
    for (const lang of ["ar", "fr"]) {
      const route = "/" + lang + "/updates/" + item.slug;
      const app = React.createElement(
        PreloadedContentProvider,
        { items: [item] },
        React.createElement(StaticRouter, { location: route }, React.createElement(App))
      );
      const appHtml = renderToString(app);
      const seo = getContentSEO(item, lang);
      const bootstrap = '<script id="dmc-prerendered-content" type="application/json">' +
        JSON.stringify([item]).replace(/</g, "\\u003c") + "</script>";
      const html = template
        .replace(/<html[^>]*>/i, '<html lang="' + lang + '" dir="' + (lang === "ar" ? "rtl" : "ltr") + '">')
        .replace(/<title>[\s\S]*?<\/title>/i, "")
        .replace(/<meta\s+(?:name|property)="(?:description|robots|googlebot|theme-color|og:[^"]+|twitter:[^"]+)"[^>]*>/gi, "")
        .replace(/<link\s+rel="(?:canonical|alternate)"[^>]*>/gi, "")
        .replace(/<link\s+rel="preload" as="image" href="[^"]+"[^>]*>/gi, "")
        .replace("</head>", articleHeadMarkup(seo, item, lang) + bootstrap + "</head>")
        .replace('<div id="root"></div>', '<div id="root">' + appHtml + "</div>");
      const output = join(root, "dist", lang, "updates", item.slug, "index.html");
      await mkdir(dirname(output), { recursive: true });
      await writeFile(output, html);
      articleRoutes.push(route);
      console.log("Prerendered published article " + route);
    }
  }

  // Unknown/new locale routes never fall through to the root document (which
  // intentionally redirects to /ar). This shell mounts React normally and lets
  // the existing route table resolve the original browser URL.
  const appShell = template
    .replace(/<title>[\s\S]*?<\/title>/i, "<title>DMC Group</title>")
    .replace(/<meta\s+name="description"[^>]*>/i, '<meta name="description" content="DMC Group — services aux bâtiments et aux projets immobiliers.">')
    .replace(/<meta\s+name="robots"[^>]*>/i, '<meta name="robots" content="noindex,follow">')
    .replace(/<meta\s+name="googlebot"[^>]*>/i, '<meta name="googlebot" content="noindex,follow">')
    .replace(/<link\s+rel="preload" as="image" href="[^"]+"[^>]*>/gi, "")
    .replace('<div id="root"></div>', '<div id="root" data-render-mode="client"></div>');
  await writeFile(join(root, "dist", "app-shell.html"), appShell);
  console.log("Generated the non-redirecting public route fallback shell.");

  await writeFile(join(root, "dist", "prerendered-content.json"), JSON.stringify({
    articles: publishedContent.map((item) => ({ slug: item.slug, contentType: item.contentType })),
    routes: articleRoutes
  }, null, 2));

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

  const sitemapRoutes = [...new Set([...routes, ...articleRoutes])];
  const sitemap = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...sitemapRoutes.map((route) => `  <url><loc>${siteUrl}${route}</loc></url>`),
    '</urlset>',
    ''
  ].join("\n");
  await writeFile(join(root, "dist/sitemap.xml"), sitemap);
  await writeFile(join(root, "dist/robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);
} finally {
  await server.close();
}
