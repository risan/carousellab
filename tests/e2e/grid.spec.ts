import { devices } from "@playwright/test";
import {
  PHOTOS,
  expect,
  expectFolds,
  expectSame,
  openTool,
  saveSlides,
  start,
  test,
  withoutFilm,
} from "./helpers";

test("one photo becomes nine posts that fit together, numbered from the bottom right", async ({
  page,
}) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "Profile grid" }).click();
  await page.locator("input[type=file]").setInputFiles(PHOTOS[2]!);
  await expect(page.getByText("9 posts. The lines show where they are cut.")).toBeVisible();
  await withoutFilm(page);
  await page.getByRole("button", { name: "Preview" }).click();
  await expect(page.getByTestId("profile")).toBeVisible();
  await page.getByRole("button", { name: "Save the posts" }).click();
  await page.getByLabel("Format").selectOption("png");
  // They stand in the dialog as on the profile.
  const posts = await saveSlides(page);
  expect(new Set(posts.map(({ size }) => size))).toEqual(new Set(["1080x1440"]));
  expect(posts.map(({ name }) => Number(/-(\d+)\.png$/.exec(name)![1]))).toEqual([
    9, 8, 7, 6, 5, 4, 3, 2, 1,
  ]);

  for (const row of [0, 1, 2]) {
    expectFolds(posts.slice(row * 3, row * 3 + 3));
  }

  for (let i = 0; i < 6; i++) {
    expectSame(posts[i]!.bottom, posts[i + 3]!.top, `cut below tile ${i + 1}`);
  }
});

test("changes between a carousel and a grid, and between sizes", async ({ page }) => {
  await start(page, PHOTOS, "grid-pinned");
  await withoutFilm(page);
  await openTool(page, "Design");
  await expect(page.locator("[data-design=grid-pinned]")).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "3 posts" }).click();
  await expect(page.getByText("3 posts. The lines show")).toBeVisible();

  const designs = page.locator("[data-design]");

  for (const design of await designs.all()) {
    await design.click();
    await expect(design).toHaveAttribute("aria-pressed", "true");
  }

  await page.getByRole("button", { name: "Carousel", exact: true }).click();
  await expect(page.locator("[data-design=scrapbook]")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("button", { name: "Portrait 4:5" })).toBeVisible();
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByText("3 posts. The lines show")).toBeVisible();
});

test("a photo fills one post, a row or the grid, and new photos do not change the layout", async ({
  page,
}) => {
  await start(page, PHOTOS.slice(0, 2), "grid-collage");
  await withoutFilm(page);
  const stage = page.getByTestId("stage");
  const column = (await stage.locator("canvas").last().boundingBox())!;
  await page.mouse.click(column.x + column.width / 2, column.y + column.height - 20);
  const selection = page.getByTestId("selection");
  const size = async () => {
    const { width, height } = (await selection.boundingBox())!;

    return [Math.round(width / column.width), Math.round((height / column.height) * 3)];
  };
  await page.getByRole("button", { name: "1 row" }).click();
  expect(await size()).toEqual([3, 1]);
  await page.getByRole("button", { name: "All posts" }).click();
  expect(await size()).toEqual([3, 3]);
  await page.getByRole("button", { name: "1 post", exact: true }).click();
  expect(await size()).toEqual([1, 1]);
  const before = await selection.boundingBox();

  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(PHOTOS[2]!);
  await expect(page.getByText("Your layout stays as it is.")).toBeVisible();
  await expect(page.getByText("Not used")).toBeVisible();
  await openTool(page, "Design");
  // This size is chosen already, so pressing it changes nothing.
  await page.getByRole("button", { name: "9 posts" }).click();
  await page.mouse.click(before!.x + 20, before!.y + 20);
  expect(await selection.boundingBox()).toEqual(before);
});

test("a grid is still a grid after a reload", async ({ page }) => {
  await start(page, PHOTOS, "grid-checkers");
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Nine tiles");
  await page.getByRole("button", { name: "6 posts" }).click();
  await page.getByRole("button", { name: "Back to all projects" }).click();
  await page.getByRole("button", { name: "Open Nine tiles" }).click();
  await expect(page.getByText("6 posts. The lines show")).toBeVisible();
});

test.describe("on a phone", () => {
  const { defaultBrowserType: _, ...phone } = devices["iPhone SE"];
  test.use(phone);

  test("the whole grid is on the screen", async ({ page }) => {
    await start(page, PHOTOS, "grid-collage");
    const stage = (await page.getByTestId("stage").boundingBox())!;

    for (const canvas of await page.getByTestId("stage").locator("canvas").all()) {
      const box = (await canvas.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(phone.viewport.width);
      expect(box.y).toBeGreaterThanOrEqual(stage.y);
      expect(box.y + box.height).toBeLessThanOrEqual(stage.y + stage.height);
    }
  });
});
