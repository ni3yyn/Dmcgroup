import React from "react";
import { hydrateRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import "./styles.css";
import "./components/common/ux-enhancements.css";
import "./components/common/ux-polish.css";
import "./components/common/typography.css";
import "./components/common/gallery-services.css";
import "./components/common/public-content.css";
import "./components/common/brand-layout.css";
import "./components/brand/banner-atmosphere.css";
import "./components/cards/service-cards.css";

hydrateRoot(
  document.getElementById("root")!,
  <React.StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
);
