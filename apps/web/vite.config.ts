import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
      "@devashish/shared": path.resolve(
        import.meta.dirname,
        "../../packages/shared/src/index.ts",
      ),
    },
  },
  server: {
    port: 5173,
    host: "0.0.0.0",
    proxy: {
      "/api": {
        target: process.env.VITE_API_URL || "http://localhost:8787",
        changeOrigin: true,
      },
      "/robots.txt": {
        target: process.env.VITE_API_URL || "http://localhost:8787",
        changeOrigin: true,
      },
      "/sitemap.xml": {
        target: process.env.VITE_API_URL || "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
