/// <reference types="vitest/config" />
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ mode }) => ({
  // The site is served from a sub-path (/bop-radar/compare/), so its build uses relative asset URLs.
  base: mode === "site" ? "./" : "/",
  plugins: [react()],
  server: { port: 5173, fs: { allow: [".."] } }, // tests read ../site
  test: {
    environment: "jsdom",
    setupFiles: ["src/test/setup.ts"],
    globals: false,
    css: { include: [/\.css\?raw$/] }, // theme.test.ts reads the stylesheets as text
  },
}));
