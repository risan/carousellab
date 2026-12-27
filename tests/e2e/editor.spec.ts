import { readFileSync } from "node:fs";
import type { Page } from "@playwright/test";
import { unzipSync } from "fflate";
import {
  PHOTOS,
  changeStored,
  clickSlide,
  expect,
  expectFolds,
  openTool,
  saveSlides,
  start,
  test,
  withoutFilm,
} from "./helpers";

test("from sample photos to a finished carousel", async ({ page }) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or try it with sample photos" }).click();
  await expect(page.getByTestId("stage").locator("canvas").nth(5)).toBeAttached();
  await page.getByRole("button", { name: "Preview" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Next slide" }).click();
  await expect(dialog.getByRole("button", { name: "Previous slide" })).toBeVisible();
  await page.getByRole("button", { name: "On your profile" }).click();
  await expect(page.getByText("Your profile shows the middle")).toBeVisible();
});

test("saved slides have the right size and fit together at the folds", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "scrapbook");
  await withoutFilm(page);
  await clickSlide(page, 0.5, 0.4);
  await page.getByRole("button", { name: "3 slides" }).click();
  // Pressing it again changes nothing.
  await page.getByRole("button", { name: "3 slides" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Format").selectOption("png");
  const slides = await saveSlides(page);

  expect(slides).toHaveLength(3);

  expect(new Set(slides.map(({ size }) => size))).toEqual(new Set(["1080x1350"]));
  expectFolds(slides);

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
  await start(page, PHOTOS.slice(0, 1), "gallery");
  await openTool(page, "Colour");
  await page.getByRole("button", { name: "Background", exact: true }).click();
  await page.getByRole("button", { name: "Your photo" }).click();
  const shown = page.getByTestId("stage").locator("canvas");
  const count = await shown.count();
  await page.getByRole("button", { name: `Add an empty slide after slide ${count}` }).click();
  await page.getByRole("button", { name: `Add an empty slide after slide ${count + 1}` }).click();
  await expect(shown).toHaveCount(count + 2);
  // Right away, while the film for the screen is still being developed.
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const slides = await saveSlides(page);
  expectFolds(slides);
});

test("stories in double size", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1));
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByRole("button", { name: "Story 9:16" }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await page.getByLabel("Size").selectOption("Double, for print");
  const slides = await saveSlides(page);
  expect(slides[0]!.size).toBe("2160x3840");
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
  await clickSlide(page, 0.5, 0.4);
  await expect(selection).toBeVisible();

  // Undo right after a small step takes back that step, and redo brings it back.
  const still = (await selection.boundingBox())!;
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Control+z");
  await page.keyboard.press("Control+Shift+z");
  await clickSlide(page, 0.5, 0.4);
  expect((await selection.boundingBox())!.x).toBeGreaterThan(still.x + 10);

  // A small step and a deletion right after it are two steps.
  const last = (await selection.boundingBox())!;
  await page.keyboard.press("Shift+ArrowRight");
  await page.keyboard.press("Delete");
  await page.keyboard.press("Control+z");
  await clickSlide(page, 0.5, 0.4);
  expect((await selection.boundingBox())!.x).toBeGreaterThan(last.x + 10);
  await page.keyboard.press("Control+z");
  await clickSlide(page, 0.5, 0.4);
  expect((await selection.boundingBox())!.x).toBeCloseTo(last.x, 0);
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
  // A word that is too long breaks, and does not run out of its box over a fold.
  const before = (await page.getByTestId("selection").boundingBox())!;
  await page.locator("#layer-text").fill("a".repeat(60));
  await expect
    .poll(async () => (await page.getByTestId("selection").boundingBox())!.height)
    .toBeGreaterThan(before.height * 1.8);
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
  await page.getByRole("button", { name: "Back to all projects" }).click();
  await expect(page.getByRole("button", { name: "Open Summer in Porto" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Open Summer in Porto" }).click();
  await openTool(page, "Photos");
  await expect(page.getByRole("button", { name: "Photo 3: cups.jpg" })).toBeVisible();
  await page.getByRole("button", { name: "Back to all projects" }).click();
  await page.getByRole("button", { name: "Delete Summer in Porto" }).click();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.getByText("Summer in Porto")).toBeHidden();
  await page.reload();
  await expect(page.getByRole("heading", { name: "Choose your photos" })).toBeVisible();
  await expect(page.getByText("Summer in Porto")).toBeHidden();
});

test("changes are stored by themselves", async ({ page }) => {
  await start(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Never closed");
  await page.waitForTimeout(1500);
  await page.reload();
  await page.getByRole("button", { name: "Open Never closed" }).click();
  await expect(page.getByLabel("Title")).toHaveValue("Never closed");
});

/** Makes the browser slow when it stores photos. */
const slowly = (page: Page) =>
  page.addInitScript(() => {
    const { arrayBuffer } = Blob.prototype;
    Blob.prototype.arrayBuffer = async function (this: Blob) {
      await new Promise((done) => setTimeout(done, 400));

      return arrayBuffer.call(this);
    };
  });

test("two presses on Back during a slow save", async ({ page }) => {
  await slowly(page);
  await start(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Slow");
  await page.getByRole("button", { name: "Back to all projects" }).dblclick();
  await page.getByRole("button", { name: "Open Slow" }).click();
  await expect(page.getByTestId("stage")).toBeVisible();
});

test("the browser asks before it closes a page with changes that are not stored", async ({
  page,
}) => {
  await slowly(page);
  await start(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("Not yet");
  const asked = page.waitForEvent("dialog");
  const reload = page.reload();
  expect((await asked).type()).toBe("beforeunload");
  await (await asked).accept();
  await reload;
});

test.describe("when the disk is full", () => {
  test.use({ allowed: /disk is full/ });

  test("changes stay on the screen, and can be left behind", async ({ page }) => {
    await page.addInitScript(() => {
      const { put } = IDBObjectStore.prototype;
      IDBObjectStore.prototype.put = function (this: IDBObjectStore, ...args) {
        if ("isFull" in window && window.isFull) {
          throw new Error("The disk is full.");
        }

        return put.apply(this, args);
      };
    });
    const setFull = (isFull: boolean) =>
      page.evaluate((value) => Object.assign(window, { isFull: value }), isFull);
    await start(page);
    await openTool(page, "Design");
    const title = page.getByLabel("Title");
    const back = page.getByRole("button", { name: "Back to all projects" });
    await title.fill("Stored");
    await back.click();
    await page.getByRole("button", { name: "Open Stored" }).click();

    // Taking the change back also takes the message away.
    await setFull(true);
    await title.fill("Lost");
    await title.blur();
    await expect(page.getByRole("alert")).toContainText("no room");
    await back.click();
    await expect(page.getByTestId("stage")).toBeVisible();
    await page.getByRole("button", { name: "Undo" }).click();
    await expect(page.getByRole("alert")).toBeHidden();

    // Leaving without saving does not save, also when the disk has room again.
    await title.fill("Lost");
    await title.blur();
    await expect(page.getByRole("alert")).toContainText("no room");
    await setFull(false);
    await page.getByRole("button", { name: "Close without saving" }).click();
    await expect(page.getByRole("button", { name: "Open Stored" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Open Lost" })).toBeHidden();
  });
});

test("removed photos leave the storage, and come back with undo", async ({ page }) => {
  await start(page);
  await withoutFilm(page);
  const stored = () =>
    page.evaluate(
      () =>
        new Promise<number>((done) => {
          indexedDB.open("carousel-lab").onsuccess = ({ target }) => {
            const db = (target as IDBOpenDBRequest).result;
            const count = db.transaction("photos").objectStore("photos").count();
            count.onsuccess = () => {
              db.close();
              done(count.result);
            };
          };
        }),
    );
  await expect.poll(stored).toBe(3);
  await openTool(page, "Photos");
  await page.getByRole("button", { name: /^Photo 3/ }).click();
  await page.getByRole("button", { name: "Remove" }).click();
  await expect.poll(stored).toBe(2);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(stored).toBe(3);
});

test("slides wait for photos that are still being read", async ({ page }) => {
  await page.addInitScript(() => {
    const original = window.createImageBitmap;
    window.createImageBitmap = async (image: ImageBitmapSource, ...rest: unknown[]) => {
      if ("isSlow" in window) {
        await new Promise((done) => setTimeout(done, 1500));
      }

      return original(image, ...(rest as [ImageBitmapOptions?]));
    };
  });
  await start(page, PHOTOS.slice(0, 1));
  await withoutFilm(page);
  await openTool(page, "Photos");
  await page.evaluate(() => Object.assign(window, { isSlow: true }));
  await page.locator("input[type=file]").setInputFiles(PHOTOS.slice(1));
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByText(/Reading photo \d of 2/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Make the slides" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Make the slides" })).toBeVisible();
});

test("a new slide comes behind a photo over whole slides", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "scrapbook");
  await withoutFilm(page);
  await clickSlide(page, 0.5, 0.4);
  await page.getByRole("button", { name: "3 slides" }).click();
  await page.getByRole("button", { name: "Add an empty slide after slide 1" }).click();
  await expect(page.getByText("the new slide is behind the photo")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const slides = await saveSlides(page);
  expect(slides).toHaveLength(4);
  expectFolds(slides.slice(0, 3));
});

test.describe("with two tabs", () => {
  test.use({ allowed: /another tab/ });

  test("an old tab does not replace newer changes", async ({ page, context }) => {
    await start(page);
    await openTool(page, "Design");
    await page.getByLabel("Title").fill("First");
    await page.waitForTimeout(1500);
    const other = await context.newPage();
    await other.goto("/create");
    await other.getByRole("button", { name: "Open First" }).click();
    await other.getByLabel("Title").fill("Second");
    await other.getByRole("button", { name: "Back to all projects" }).click();
    await expect(other.getByRole("button", { name: "Open Second" })).toBeVisible();

    await page.getByLabel("Title").fill("Third");
    await expect(page.getByRole("alert")).toContainText("in another tab");
    await page.getByRole("button", { name: "Back to all projects" }).click();
    await expect(page.getByTestId("stage")).toBeVisible();
    await page.getByRole("button", { name: "Close without saving" }).click();
    await expect(page.getByRole("button", { name: "Open Second" })).toBeVisible();
  });
});

test.describe("without the graphics card", () => {
  test.use({ allowed: /WebGL|graphics|film/i });

  test("slides can be saved without film", async ({ page }) => {
    await page.addInitScript(() => {
      const { getContext } = HTMLCanvasElement.prototype;
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args: never) {
        return args[0] === "webgl2" ? null : getContext.apply(this, args);
      } as typeof getContext;
    });
    await start(page, PHOTOS.slice(0, 1));
    await expect(page.getByText("You see the plain photos.")).toBeVisible();
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByRole("button", { name: "Make the slides" }).click();
    await page.getByRole("button", { name: "Make them without film" }).click();
    await expect(page.getByTestId("saved")).toBeVisible();
  });
});

test("photos can change places, and the frames stay", async ({ page }) => {
  await start(page, PHOTOS, "scrapbook");
  await openTool(page, "Photos");
  const names = () =>
    page
      .getByRole("button", { name: /^Photo \d/ })
      .evaluateAll((all) => all.map((one) => one.getAttribute("aria-label")!.slice(9)));
  const [first, second, third] = await names();
  await page.getByRole("button", { name: /^Photo 1/ }).click();
  await page.getByRole("button", { name: "Later" }).click();
  expect(await names()).toEqual([second, first, third]);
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
  test.use({ allowed: /could not be decoded|no photo|not supported|picture|photo/i });

  test("opens HEIC, and says when a file is no photo", async ({ page }) => {
    await start(page, ["tests/e2e/photos/phone.heic", "tests/e2e/helpers.ts"]);
    await expect(page.getByText("One file could not be opened as a photo.")).toBeVisible();
    await openTool(page, "Photos");
    await expect(page.getByRole("button", { name: "Photo 1: phone.heic" })).toBeVisible();
  });
});

test("a black and white design stays black and white after a shuffle", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 2), "numbers");
  await openTool(page, "Colour");

  for (let i = 0; i < 4; i++) {
    await page.getByRole("button", { name: "Shuffle" }).click();
    await expect(
      page.locator("button[aria-pressed=true]", { hasText: /Black on|White on/ }),
    ).toHaveCount(1);
  }
});

test("a project with a removed design opens as it was, and a shuffle gives it a new design", async ({
  page,
}) => {
  await start(page, PHOTOS.slice(0, 2), "gallery");
  await page.getByRole("button", { name: "Back to all projects" }).click();
  const open = page.getByRole("button", { name: /^Open / });
  await expect(open).toBeVisible();
  await changeStored(page, {
    design: "riviera",
    backdrop: "waves",
    film: { id: "fujifilm_pro_400h", strength: 100, grain: 60 },
  });
  await page.reload();
  await open.click();
  await openTool(page, "Colour");
  await page.getByRole("button", { name: "Background", exact: true }).click();
  const plain = page.getByRole("button", { name: "Plain", exact: true });
  await expect(plain).toHaveAttribute("aria-pressed", "false");

  await page.getByRole("button", { name: "Shuffle" }).click();
  await expect(plain).toHaveAttribute("aria-pressed", "true");
  await openTool(page, "Film");
  await expect(page.getByRole("button", { name: /Portra 400/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await openTool(page, "Design");
  await expect(page.locator("[data-design=lowercase]")).toHaveAttribute("aria-pressed", "true");
});

test("letters with accents and tails are not cut off", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "midnight");
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByLabel("Title").fill("\u00c9t\u00e9 J");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const [midnight] = await saveSlides(page);
  expect(Math.max(...midnight!.top)).toBeLessThan(40);
  expect(Math.max(...midnight!.left)).toBeLessThan(40);
});

test("the photos of a turned strip are listed from top to bottom", async ({ page }) => {
  await start(page, PHOTOS, "booth");
  await openTool(page, "Photos");
  const photos = page.getByRole("button", { name: /^Photo \d/ });
  await expect(photos).toHaveCount(3);
  const names = await photos.evaluateAll((all) =>
    all.map((one) => one.getAttribute("aria-label")!.slice(9)),
  );
  expect(names).toEqual(PHOTOS.map((path) => path.split("/").at(-1)));
});
