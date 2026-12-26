import { PHOTOS, expect, saveSlides, start, test } from "./helpers";

/** Runs in WebKit, the engine of Safari, as a phone. It differs most in storage, touch and pictures. */
test("a carousel is made, saved and opened again", async ({ page }) => {
  await start(page, [...PHOTOS, "tests/e2e/photos/phone.heic"], "scrapbook");
  const slide = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
  await page.touchscreen.tap(slide.x + slide.width / 2, slide.y + slide.height * 0.4);
  await expect(page.getByTestId("selection")).toBeVisible();
  await page.getByRole("button", { name: "2 slides" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  expect((await saveSlides(page))[0]!.size).toBe("1080x1350");
  await page.getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Back to all carousels" }).click();
  await expect(page.getByRole("button", { name: /^Open / })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /^Open / }).click();
  await page.getByRole("navigation").getByRole("button", { name: "Photos" }).click();
  await expect(page.getByRole("button", { name: /^Photo 4/ })).toBeVisible();

  // On its side, the tools move next to the slides.
  await page.setViewportSize({ width: 750, height: 342 });
  const panel = (await page.getByTestId("panel").boundingBox())!;
  const stage = (await page.getByTestId("stage").boundingBox())!;
  expect(stage.x).toBeGreaterThanOrEqual(panel.x + panel.width);

  // Also on the smallest phone, all tools can be reached.
  await page.setViewportSize({ width: 568, height: 320 });

  for (const tool of await page.getByRole("navigation").getByRole("button").all()) {
    await expect(tool).toBeInViewport({ ratio: 1 });
  }
});
