import { defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config.ts";

/* `npm test`: unit tests of plain modules (Node) and journey tests of real screens (jsdom,
   Testing Library, the API answered by MSW). The API client needs an absolute base in Node. */
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      env: { VITE_API_BASE: "http://school.test/api/v1" },
      projects: [
        { extends: true, test: { name: "unit", include: ["test/unit/**/*.test.ts"], environment: "node" } },
        {
          extends: true,
          test: {
            name: "journeys",
            include: ["test/journeys/**/*.test.{ts,tsx}"],
            environment: "jsdom",
            setupFiles: ["test/setup/dom.ts"],
            testTimeout: 15_000
          }
        }
      ]
    }
  })
);
