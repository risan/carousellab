import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT) || 48317;

/** Tests the built site, so run `npm run build` first. */
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    serviceWorkers: "block",
  },
  projects: [
    {
      name: "chromium",
      testIgnore: "safari.spec.ts",
      use: {
        ...devices["Desktop Chrome"],
        // Film needs WebGL 2, also on computers without a graphics card.
        launchOptions: { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
      },
    },
    { name: "webkit", testMatch: "safari.spec.ts", use: devices["iPhone 14"] },
  ],
  webServer: {
    // Without --ignore-lock, Astro goes to the background when an agent starts it, and Playwright sees it end.
    command: `npx astro preview --port ${PORT} --ignore-lock`,
    url: `http://localhost:${PORT}`,
  },
});
