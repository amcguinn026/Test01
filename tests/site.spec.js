// Tests that use the site in a browser like a person would.
const { test, expect } = require("@playwright/test");
const { SAMPLE, STEPS, currentPanel, fillCurrentStep, next, completeQuestionnaire } = require("./helpers");

test.beforeEach(async ({ page }) => {
  page.errors = [];
  page.on("pageerror", (e) => page.errors.push(e.message));
  await page.goto("/");
});

test.afterEach(async ({ page }) => {
  expect(page.errors, "JavaScript errors on the page").toEqual([]);
});

test("has a title, description and share image for link previews", async ({ page, request }) => {
  await expect(page).toHaveTitle(/Mudando/);
  const meta = (sel) => page.locator(sel).getAttribute("content");
  expect(await meta('meta[name="description"]')).toBeTruthy();
  expect(await meta('meta[property="og:title"]')).toMatch(/Mudando/);
  const image = await meta('meta[property="og:image"]');
  const path = new URL(image).pathname.replace(/^\/Test01/, "");
  const res = await request.get(path);
  expect(res.ok()).toBe(true);
  expect(res.headers()["content-type"]).toMatch(/image/);
});

test("shows one step at a time with a progress bar", async ({ page }) => {
  await expect(page.locator(".progress-count")).toHaveText(`Step 1 of ${STEPS}`);
  await expect(currentPanel(page)).toHaveCount(1);
  await expect(currentPanel(page).locator("legend")).toHaveText("About you");
  await expect(page.locator('[data-step="3"]')).toBeDisabled();
});

test("won't move on until required questions are answered", async ({ page }) => {
  await next(page);
  await expect(page.locator(".progress-count")).toHaveText(`Step 1 of ${STEPS}`);
  await expect(page.locator("#firstName-error")).toHaveText("Please fill in this question.");
  await expect(page.locator('[name="firstName"]')).toBeFocused();

  await fillCurrentStep(page);
  await expect(page.locator(".field-error")).toHaveCount(0);
  await next(page);
  await expect(page.locator(".progress-count")).toHaveText(`Step 2 of ${STEPS}`);

  await currentPanel(page).locator('[data-go="back"]').click();
  await expect(page.locator(".progress-count")).toHaveText(`Step 1 of ${STEPS}`);
  await expect(page.locator('[name="firstName"]')).toHaveValue(SAMPLE.firstName);
});

test("catches a mistyped NIE and a postcode from the wrong province", async ({ page }) => {
  await fillCurrentStep(page);
  await next(page);

  const nie = page.locator('[name="nie"]');
  await nie.fill("X1234567A");
  await nie.blur();
  await expect(page.locator("#nie-error")).toContainText("last letter");
  await nie.fill("X1234567L");
  await expect(page.locator("#nie-error")).toHaveCount(0);

  await fillCurrentStep(page, { ...SAMPLE, nie: "X1234567L" });
  await next(page);
  await fillCurrentStep(page, { ...SAMPLE, postcode: "08001" });
  await next(page);
  await expect(page.locator("#postcode-error")).toContainText("start with 28");
  await expect(page.locator(".progress-count")).toHaveText(`Step 3 of ${STEPS}`);
});

test("asks for the landlord only when renting", async ({ page }) => {
  for (let i = 0; i < 6; i++) {
    await fillCurrentStep(page);
    await next(page);
  }
  const landlord = page.locator('[name="landlord"]');
  await page.selectOption('[name="housing"]', "owner");
  await expect(landlord).toBeHidden();
  await page.selectOption('[name="housing"]', "rental");
  await expect(landlord).toBeVisible();
  await next(page);
  await expect(page.locator("#landlord-error")).toBeVisible();
});

test("fills and downloads each form, and all three in one file", async ({ page }) => {
  await completeQuestionnaire(page);
  await expect(page.locator(".progress-count")).toHaveText("All steps done");

  for (const id of ["ex15", "padron", "ta1", "all"]) {
    const button = id === "all" ? page.locator("#download-all") : page.locator(`[data-form="${id}"]`);
    const [download] = await Promise.all([page.waitForEvent("download"), button.click()]);
    const file = await download.path();
    const bytes = require("fs").readFileSync(file);
    expect(bytes.subarray(0, 5).toString(), `${id} is a PDF`).toBe("%PDF-");
    expect(bytes.length).toBeGreaterThan(20_000);
    if (id === "all") expect(download.suggestedFilename()).toBe("Mudando-Spanish-forms-filled.pdf");
  }
  await expect(page.locator("#status")).toHaveClass("success");
});

test("saves answers in the browser and loads them again", async ({ page }) => {
  await completeQuestionnaire(page);
  await page.click("#save");
  await page.reload();
  await expect(page.locator(".saved-note")).toBeVisible();
  await page.click(`[data-step="${STEPS}"]`);
  await expect(page.locator(".progress-count")).toHaveText("All steps done");
  page.once("dialog", (d) => d.accept());
  await page.click("#clear");
  await expect(page.locator(".saved-note")).toHaveCount(0);
  await expect(page.locator(".progress-count")).toHaveText(`Step 1 of ${STEPS}`);
  await expect(page.locator('[name="firstName"]')).toHaveValue("");
});

test("explains where to start, with official links that open in a new tab", async ({ page }) => {
  const steps = page.locator("#start .guide > li");
  await expect(steps).toHaveCount(3);
  await expect(steps.nth(0)).toContainText("NIE");
  await expect(steps.nth(1)).toContainText("Padrón");
  await expect(steps.nth(2)).toContainText("Social Security");
  const hosts = await page.locator("#start a").evaluateAll((links) =>
    links.map((a) => [new URL(a.href).hostname, a.target, a.rel]));
  expect(hosts.map(([h]) => h)).toEqual([
    "icp.administracionelectronica.gob.es",
    "sede.policia.gob.es",
    "www.madrid.es",
    "portal.seg-social.gob.es",
  ]);
  for (const [, target, rel] of hosts) {
    expect(target).toBe("_blank");
    expect(rel).toContain("noopener");
  }
});
