import { defineConfig } from "vitest/config";
import { resolve } from "node:path";

export default defineConfig({
  test: {
    environment: "node",
    globals: true,
    include: ["test/db/**/*.{test,spec}.ts"],
    testTimeout: 30000,
  },
  resolve: {
    alias: { "@": resolve(__dirname, ".") },
  },
});
