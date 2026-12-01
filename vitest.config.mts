import react from "@vitejs/plugin-react";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const shared = {
  plugins: [react()],
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
};

const testOptions = {
  environment: "jsdom" as const,
  setupFiles: ["./vitest.setup.ts"],
  css: false,
};

// Integration files truncate the same TEST_DATABASE_URL tables, so they run one file at
// a time. Everything else keeps running in parallel.
export default defineConfig({
  test: {
    projects: [
      {
        ...shared,
        test: {
          ...testOptions,
          name: "unit",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.integration.test.{ts,tsx}"],
        },
      },
      {
        ...shared,
        test: {
          ...testOptions,
          name: "integration",
          include: ["src/**/*.integration.test.{ts,tsx}"],
          fileParallelism: false,
        },
      },
    ],
  },
});
