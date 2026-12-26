import { readFileSync } from "node:fs";
import { unzipSync } from "fflate";
import {
  PHOTOS,
  clickSlide,
  expect,
  expectFolds,
  openTool,
  savedSlides,
  start,
  test,
  withoutFilm,
} from "./helpers";

test("from sample photos to a finished carousel", async ({ page }) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or try it with sample photos" }).click();
  await expect(page.getByTestId("stage").locator("canvas").nth(5)).toBeAttached();
  await page.getByRole("button", { name: "Preview" }).click();
  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByRole("button", { name: "Previous slide" })).toBeVisible();
  await page.getByRole("button", { name: "On your profile" }).click();
  await expect(page.getByText("Your profile shows the middle")).toBeVisible();
});

test("saved slides have the right size and fit together at the folds", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "scrapbook");
  await withoutFilm(page);
  await clickSlide(page, 0.5, 0.4);
  await page.getByRole("button", { name: "3 slides" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Format").selectOption("png");
  await page.getByRole("button", { name: "Make the slides" }).click();
  await expect(page.getByTestId("saved")).toBeVisible();
  const slides = await savedSlides(page);

  expect(slides).toHaveLength(3);

  expect(new Set(slides.map(({ size }) => size))).toEqual(new Set(["1080x1350"]));
  await expectFolds(page);

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: "Save all as a ZIP file" }).click(),
  ]);
  const files = Object.keys(unzipSync(readFileSync(await download.path())));
  expect(download.suggestedFilename()).toMatch(/\.zip$/);
  expect(files).toHaveLength(slides.length);
  expect(files[0]).toMatch(/-01\.png$/);
});

test("a blurred background goes on over empty slides", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "haze");
  const slides = page.getByTestId("stage").locator("canvas");
  const count = await slides.count();
  await page.getByRole("button", { name: `Add an empty slide after slide ${count}` }).click();
  await page.getByRole("button", { name: `Add an empty slide after slide ${count + 1}` }).click();
  await expect(slides).toHaveCount(count + 2);
  // Right away, while the film for the screen is still being developed.
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByRole("button", { name: "Make the slides" }).click();
  await expect(page.getByTestId("saved")).toBeVisible({ timeout: 40_000 });
  await expectFolds(page);
});

test("stories in double size", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1));
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByRole("button", { name: "Story 9:16" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Size").selectOption("Double, for print");
  await page.getByRole("button", { name: "Make the slides" }).click();
  await expect(page.getByTestId("saved")).toBeVisible();
  expect((await savedSlides(page))[0]!.size).toBe("2160x3840");
});

test("every design works with the same photos", async ({ page }) => {
  await start(page);
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Our own words");
  const designs = page.locator("[data-design]");

  for (let i = 0; i < (await designs.count()); i++) {
    await designs.nth(i).click();
    await expect(designs.nth(i)).toHaveAttribute("aria-pressed", "true");
    // A title that people wrote stays, and so does their film.
    await expect(page.getByLabel("Title")).toHaveValue("Our own words");
  }

  await openTool(page, "Film");
  await expect(page.getByRole("button", { name: "No film" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("moves, resizes, copies and deletes a photo, and undoes it", async ({ page }) => {
  await start(page, PHOTOS, "scrapbook");
  await withoutFilm(page);
  const selection = page.getByTestId("selection");
  await clickSlide(page, 0.5, 0.4);
  const before = (await selection.boundingBox())!;
  const middle = [before.x + before.width / 2, before.y + before.height / 2] as const;
  await page.mouse.move(...middle);
  await page.mouse.down();
  await page.keyboard.down("Alt");
  await page.mouse.move(middle[0] + 50, middle[1] + 30, { steps: 4 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
  const moved = (await selection.boundingBox())!;
  expect(moved.x - before.x).toBeCloseTo(50, 0);
  expect(moved.y - before.y).toBeCloseTo(30, 0);

  const handle = (await page.locator("[data-handle=se]").boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x - 80, handle.y - 80, { steps: 4 });
  await page.mouse.up();
  expect((await selection.boundingBox())!.width).toBeLessThan(moved.width - 50);

  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("button", { name: "Undo" }).click();
  await clickSlide(page, 0.5, 0.4);
  expect((await selection.boundingBox())!.x).toBeCloseTo(before.x, 0);

  await page.keyboard.press("Control+d");
  await expect(page.getByRole("heading", { name: "Photo", exact: true }).first()).toBeVisible();
  await page.keyboard.press("Delete");
  await expect(selection).toBeHidden();
  await page.keyboard.press("Control+z");
  await expect(page.getByRole("button", { name: "Redo" })).toBeEnabled();
});

test("words can be written on the slide", async ({ page }) => {
  await start(page);
  await withoutFilm(page);
  await openTool(page, "Add");
  await page.getByRole("button", { name: /Loud/ }).click();
  const selection = (await page.getByTestId("selection").boundingBox())!;
  await page.mouse.dblclick(selection.x + selection.width / 2, selection.y + selection.height / 2);
  await page.keyboard.type("Hello there");
  await page.keyboard.press("Escape");
  await expect(page.locator("#layer-text")).toHaveValue("Hello there");
  await page.getByRole("button", { name: "Shrikhand" }).click();
  await page.getByRole("button", { name: "Accent", exact: true }).click();
  await expect(page.getByRole("button", { name: "Accent", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
});

test("a project is still there after a reload, until it is deleted", async ({ page }) => {
  await start(page);
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Summer in Porto");
  await page.getByRole("button", { name: "Back to all carousels" }).click();
  await expect(page.getByRole("button", { name: "Open Summer in Porto" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Open Summer in Porto" }).click();
  await openTool(page, "Photos");
  await expect(page.getByRole("button", { name: "Photo 3: cups.jpg" })).toBeVisible();
  await page.getByRole("button", { name: "Back to all carousels" }).click();
  await page.getByRole("button", { name: "Delete Summer in Porto" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Summer in Porto")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Choose your photos" })).toBeVisible();
  await expect(page.getByText("Summer in Porto")).toBeHidden();
});

test("new photos keep changes that were made by hand", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 2));
  await withoutFilm(page);
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Heart" }).click();
  const slides = page.getByTestId("stage").locator("canvas");
  const count = await slides.count();
  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(PHOTOS[2]!);
  await expect(page.getByRole("button", { name: "Photo 3: cups.jpg" })).toBeVisible();
  expect(await slides.count()).toBeGreaterThan(count);
  await expect(page.getByText("Not used")).toBeHidden();
  await openTool(page, "Design");
  await page.locator("[data-design=loud]").click();
  await expect(page.getByText("The new design has replaced your changes.")).toBeVisible();
});

test("develops a photo on film", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1));
  await openTool(page, "Film");
  await expect(page.locator("[data-film] canvas").first()).not.toHaveAttribute("width", "1", {
    timeout: 40_000,
  });
  await expect(page.getByText(/Developing film/)).toBeHidden({ timeout: 40_000 });
  await expect(page.getByRole("alert")).toBeHidden();
});

test.describe("files from a phone", () => {
  // The console names the file that is no photo.
  test.use({ allowed: /helpers|decode|could not|picture|photo/i });

  test("opens HEIC, and says when a file is no photo", async ({ page }) => {
    await start(page, ["tests/e2e/photos/phone.heic", "tests/e2e/helpers.ts"]);
    await expect(page.getByText("One file could not be opened as a photo.")).toBeVisible();
    await openTool(page, "Photos");
    await expect(page.getByRole("button", { name: "Photo 1: phone.heic" })).toBeVisible();
  });
});
