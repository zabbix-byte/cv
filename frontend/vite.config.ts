import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath } from "node:url";

const here = (p: string) => fileURLToPath(new URL(p, import.meta.url));

// Built into ../static/dist and committed: the Django image on Render has no Node, so the
// bundle ships as plain static files and WhiteNoise serves (and re-hashes) it.
export default defineConfig({
  root: here("."),
  base: "/static/dist/",
  publicDir: false,
  plugins: [react(), tailwindcss()],
  resolve: { alias: { "@": here("./src") } },
  build: {
    outDir: here("../static/dist"),
    emptyOutDir: true,
    manifest: true,
    // Django's ManifestStaticFilesStorage fails on sourceMappingURL comments it can't resolve.
    sourcemap: false,
    target: "es2022",
    cssCodeSplit: true,
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: here("src/main.ts"),
        home: here("src/pages/home.ts"),
        walkthrough: here("src/pages/walkthrough.ts"),
        study: here("src/study/main.tsx"),
      },
    },
  },
});
