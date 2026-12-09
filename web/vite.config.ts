import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { defineConfig } from "vitest/config";

import { themeCacheKey } from "./src/lib/themeCacheKey";

const themeCacheKeyHtml: Plugin = {
  name: "theme-cache-key-html",
  transformIndexHtml: (html) => html.replaceAll("%THEME_CACHE_KEY%", themeCacheKey),
};

const apiUrl = process.env.API_URL ?? "http://localhost:8080";

export default defineConfig({
  plugins: [react(), tailwindcss(), themeCacheKeyHtml],
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  server: {
    proxy: {
      "/api": apiUrl,
      "/auth": apiUrl,
    },
  },
  test: {
    projects: [
      { extends: true, test: { name: "unit", include: ["src/**/*.test.ts"] } },
      {
        extends: true,
        test: { name: "app", include: ["src/**/*.test.tsx"], environment: "jsdom", setupFiles: ["src/test/setup.ts"] },
      },
    ],
  },
});
