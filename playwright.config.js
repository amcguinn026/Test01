// Automated tests. Run them with: npm test
// They start a small local web server, open the site in Chromium and use it
// like a person would.
const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "tests",
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["github"]] : "list",
  use: {
    baseURL: "http://localhost:8765",
    browserName: "chromium",
    acceptDownloads: true,
    trace: "off",
  },
  webServer: {
    command: "python3 -m http.server 8765",
    url: "http://localhost:8765/",
    reuseExistingServer: !process.env.CI,
    stdout: "ignore",
    stderr: "ignore",
  },
});
