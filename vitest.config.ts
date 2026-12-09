import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "artifacts/furqan-coach/src"),
    },
  },
  test: {
    environment: "node",
    include: [
      "artifacts/api-server/src/**/*.test.ts",
      "artifacts/furqan-coach/src/**/*.test.ts",
    ],
  },
});
