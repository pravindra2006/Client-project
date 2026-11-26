import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@devashish/shared": path.resolve(
        import.meta.dirname,
        "./packages/shared/src/index.ts",
      ),
      "@": path.resolve(import.meta.dirname, "./apps/web/src"),
    },
  },
});
