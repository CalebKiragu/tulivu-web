import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { landingSearchPlugin } from "./landing-search-plugin";

const apiTarget = process.env.API_PROXY_TARGET ?? "http://127.0.0.1:8787";

export default defineConfig({
  plugins: [react(), tailwindcss(), landingSearchPlugin(process.env.VITE_API_BASE_URL === "https://api.tulivu.app" || process.env.VITE_STOREFRONT_DOMAIN === "tulivu.app")],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
    },
  },
  server: {
    port: 5173,
    proxy: {
      "/api": {
        target: apiTarget,
        changeOrigin: false,
      },
    },
  },
  build: {
    outDir: "dist/client",
    sourcemap: false,
  },
});
