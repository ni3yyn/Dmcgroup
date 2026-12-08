import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  // All production assets are served from the custom domain root.
  base: "/",
  plugins: [react()],
  server: { host: "0.0.0.0" },
}));
