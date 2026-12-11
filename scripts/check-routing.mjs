import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const root = process.cwd();
const dist = join(root, "dist");
const firebase = JSON.parse(readFileSync(join(root, "firebase.json"), "utf8"));
const rewrites = firebase.hosting?.rewrites || [];
const redirects = firebase.hosting?.redirects || [];
const rootRedirect = redirects.find((redirect) => redirect.source === "/");
if (!rootRedirect || rootRedirect.destination !== "/fr" || rootRedirect.type !== 301) {
  throw new Error("The canonical homepage must use a Firebase Hosting HTTP 301 redirect from / to /fr.");
}

const findRewrite = (source) => rewrites.find((rewrite) => rewrite.source === source);

for (const source of ["/ar/**", "/fr/**"]) {
  const rewrite = findRewrite(source);
  if (!rewrite || rewrite.destination !== "/app-shell.html") {
    throw new Error("Missing safe public route fallback: " + source + " must rewrite to /app-shell.html.");
  }
}
for (const source of ["/admin", "/admin/**"]) {
  const rewrite = findRewrite(source);
  if (!rewrite || rewrite.destination !== "/admin/index.html") {
    throw new Error("Admin refresh must resolve through the dedicated /admin/index.html entry: " + source);
  }
}

const appShellPath = join(dist, "app-shell.html");
const adminPath = join(dist, "admin", "index.html");
if (!existsSync(appShellPath)) throw new Error("Missing generated app-shell.html route fallback.");
if (!existsSync(adminPath)) throw new Error("Missing dedicated admin entry document.");
const rootHtmlPath = join(dist, "index.html");
if (!existsSync(rootHtmlPath)) throw new Error("Missing generated root document.");
const rootHtml = readFileSync(rootHtmlPath, "utf8");
if (rootHtml.includes("location.replace(")) {
  throw new Error("The root document must not implement the homepage redirect in client-side JavaScript.");
}
const appShell = readFileSync(appShellPath, "utf8");
if (!appShell.includes('id="root" data-render-mode="client"')) {
  throw new Error("The route fallback must use a normal React mount, not hydrate empty markup.");
}
if (appShell.includes("location.replace(")) throw new Error("The public route fallback must never redirect to the homepage.");
if (!/name="robots" content="noindex,follow"/.test(appShell)) {
  throw new Error("The generic route fallback must be noindex until a real page is resolved.");
}

const manifestPath = join(dist, "prerendered-content.json");
if (!existsSync(manifestPath)) throw new Error("Missing published-content prerender manifest.");
const manifest = JSON.parse(readFileSync(manifestPath, "utf8"));
if (!Array.isArray(manifest.articles) || !Array.isArray(manifest.routes)) {
  throw new Error("The published-content prerender manifest has an invalid structure.");
}
const slugs = manifest.articles.map((item) => String(item.slug || "").toLowerCase());
if (new Set(slugs).size !== slugs.length) throw new Error("The prerender manifest contains duplicate published slugs.");
const sitemap = readFileSync(join(dist, "sitemap.xml"), "utf8");
for (const route of manifest.routes) {
  if (!sitemap.includes(route + "</loc>")) throw new Error("Published article is missing from sitemap.xml: " + route);
  const parts = route.split("/");
  const lang = parts[1];
  const slug = parts[3];
  if (!["ar", "fr"].includes(lang) || !slug) throw new Error("Invalid published article route: " + route);
  const articlePath = join(dist, lang, "updates", slug, "index.html");
  if (!existsSync(articlePath)) throw new Error("Missing prerendered article document: " + route);
  const html = readFileSync(articlePath, "utf8");
  if (!html.includes('id="dmc-prerendered-content"') ||
      !html.includes('rel="canonical" href="https://dmcgroupe.com' + route + '"') ||
      !html.includes("<h1")) {
    throw new Error("Published article lacks hydration data, canonical metadata or server-rendered content: " + route);
  }
}
console.log("Routing verification passed: public fallbacks, admin entry, published article HTML and sitemap are consistent.");
