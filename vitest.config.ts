import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: ["./vitest.setup.ts"],
    globals: true,
    include: ["test/**/*.{test,spec}.{ts,tsx}"],
    exclude: ["test/db/**", "node_modules/**"],
  },
  resolve: {
    alias: { "@": resolve(__dirname, ".") },
  },
});
