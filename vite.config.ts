import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  // GitHub Pages is hosted below /Dmcgroup; Firebase Hosting serves from the domain root.
  base: mode === "firebase" ? "/" : "/Dmcgroup/",
  plugins: [react()],
  server: { host: "0.0.0.0" },
}));
