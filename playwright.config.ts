import { defineConfig, devices } from "@playwright/test";

// End-to-end tests against a running app and the seeded database
// (`pnpm db:deploy && pnpm db:seed`). Locally an already-running `pnpm dev` on
// E2E_PORT is reused; Next allows one dev server per checkout.
const PORT = Number(process.env.E2E_PORT ?? 3000);

export default defineConfig({
  testDir: "e2e",
  // The specs share one database and walk one listing through its lifecycle.
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm dev --port ${PORT}`,
    url: `http://localhost:${PORT}/sign-in`,
    reuseExistingServer: !process.env.CI,
    timeout: 180_000,
    // Never send real email from a test run: an empty key makes claim emails
    // print to the console instead. (A dev server you started yourself and
    // that Playwright reuses keeps its own environment.)
    env: { PLUNK_API_KEY: "" },
  },
});
