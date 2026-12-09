import React from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { PreloadedContentProvider } from "./lib/PrerenderedContent";
import type { SiteContent } from "./lib/contentModel";
import "./styles.css";
import "./components/common/ux-enhancements.css";
import "./components/common/ux-polish.css";
import "./components/common/typography.css";
import "./components/common/gallery-services.css";
import "./components/common/public-content.css";
import "./components/common/brand-layout.css";
import "./components/brand/banner-atmosphere.css";
import "./layout/header.css";
import "lenis/dist/lenis.css";

// Resolve public brand assets through Vite so root and subpath hosting use the same files.
document.documentElement.style.setProperty(
  "--dmc-section-divider-mark",
  `url("${import.meta.env.BASE_URL}assets/dmc-logo-mark-navy.svg")`
);

// Enable the preloaded Google Fonts stylesheet without an inline HTML event handler.
document.getElementById("dmc-google-fonts")?.setAttribute("media", "all");

function readPrerenderedContent(): SiteContent[] {
  const payload = document.getElementById("dmc-prerendered-content");
  if (!payload) return [];
  try {
    const value: unknown = JSON.parse(payload.textContent || "null");
    return Array.isArray(value) ? value as SiteContent[] : [];
  } catch (error) {
    console.error("Unable to read prerendered article data.", error);
    return [];
  } finally {
    payload.remove();
  }
}

const root = document.getElementById("root");
if (!root) throw new Error("The application root element is missing.");

const app = (
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <PreloadedContentProvider items={readPrerenderedContent()}>
        <App />
      </PreloadedContentProvider>
    </BrowserRouter>
  </React.StrictMode>
);

// Prerendered documents hydrate their existing HTML. Unbuilt routes use a clean
// client shell and mount without attempting to hydrate empty markup.
if (root.dataset.renderMode === "client") {
  createRoot(root).render(app);
} else {
  hydrateRoot(root, app);
}
