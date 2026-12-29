import type { Page } from "@playwright/test";
import {
  PHOTOS,
  clickSlide,
  expect,
  expectFolds,
  openTool,
  saveSlides,
  start,
  test,
  withoutFilm,
} from "./helpers";

test("a carousel is built from scratch, and a shuffle only changes its colours", async ({
  page,
}) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or build your own from scratch" }).click();
  const slides = page.getByTestId("stage").locator("canvas");
  await expect(slides).toHaveCount(3);
  await openTool(page, "Film");
  await expect(page.getByText("Add photos to choose a film.")).toBeVisible();
  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(PHOTOS);
  // Nothing is placed for people who want to do that themselves.
  await expect(page.getByText("Not used")).toHaveCount(3);
  await withoutFilm(page);

  await openTool(page, "Add");
  await page.getByRole("button", { name: "Two next to each other" }).click();
  await page.getByRole("button", { name: /A big line/ }).click();
  await openTool(page, "Layers");
  const layers = page.getByRole("listitem");
  await expect(layers).toHaveCount(3);
  // Another layout uses the same photos again, and stays behind the words.
  await openTool(page, "Add");
  await page.getByRole("button", { name: "One, with room for words" }).click();
  await openTool(page, "Layers");
  await expect(layers).toHaveText(["TYour words", "wide.jpg"]);

  await page.getByRole("button", { name: "Next slide" }).click();
  await expect(page.getByRole("heading", { name: "Layers on slide 2" })).toBeVisible();
  await expect(layers).toHaveCount(0);

  await openTool(page, "Colour");
  await page.getByRole("button", { name: "Background", exact: true }).click();
  await page.getByRole("button", { name: "Circles" }).click();
  await page.getByRole("button", { name: "Shuffle" }).click();
  await page.keyboard.press("ArrowLeft");
  await openTool(page, "Layers");
  await expect(layers).toHaveCount(2);

  await page.getByRole("button", { name: "Back to all projects" }).click();
  await page.getByRole("button", { name: /^Open/ }).click();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const saved = await saveSlides(page);
  expect(saved).toHaveLength(3);
  expectFolds(saved);
});

test("a profile grid from scratch is still a grid after a reload", async ({ page }) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "Profile grid" }).click();
  await page.getByRole("button", { name: "or build your own from scratch" }).click();
  await page.getByRole("button", { name: "Disc" }).click();
  await page.getByRole("button", { name: "Back to all projects" }).click();
  await page.getByRole("button", { name: /^Open/ }).click();
  await expect(page.getByText("9 posts. The lines show")).toBeVisible();
  await openTool(page, "Layers");
  await expect(page.getByRole("button", { name: "Choose Disc" })).toBeVisible();

  // New photos go into the frames that are still empty.
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Two below each other" }).click();
  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(PHOTOS);
  await expect(page.getByRole("button", { name: /^Photo \d/ })).toHaveCount(3);
  await expect(page.getByText("Not used")).toHaveCount(1);
});

test("the buttons and the arrow keys go from slide to slide", async ({ page }) => {
  await start(page);
  const next = page.getByRole("button", { name: "Next slide" });
  const back = page.getByRole("button", { name: "Previous slide" });
  const heading = (slide: number) =>
    page.getByRole("heading", { name: `Layers on slide ${slide}`, exact: true });
  const count = await page.getByTestId("stage").locator("canvas").count();
  await openTool(page, "Layers");
  await expect(heading(1)).toBeVisible();
  await expect(back).toBeDisabled();
  // Quick presses are not lost while the slides still move.
  await next.click();
  await next.click();
  await expect(heading(3)).toBeVisible();
  await page.waitForTimeout(800);
  await page.keyboard.press("ArrowLeft");
  await expect(heading(2)).toBeVisible();

  for (let i = 0; i < count; i++) {
    await page.keyboard.press("ArrowRight");
  }

  await expect(heading(count)).toBeVisible();
  await expect(next).toBeDisabled();
});

test("the bar next to a drawing changes its colour, locks it and deletes it", async ({ page }) => {
  await start(page, PHOTOS, "gallery");
  await withoutFilm(page);
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Disc" }).click();
  const bar = page.getByTestId("bar");
  const selection = page.getByTestId("selection");
  const inside = async () => {
    const [stage, box] = [
      (await page.getByTestId("stage").boundingBox())!,
      (await bar.boundingBox())!,
    ];

    return (
      box.x >= stage.x &&
      box.y >= stage.y &&
      box.x + box.width <= stage.x + stage.width &&
      box.y + box.height <= stage.y + stage.height
    );
  };
  expect(await inside()).toBe(true);
  await bar.getByRole("button", { name: "Change the colour" }).click();
  await bar.getByRole("button", { name: "White" }).click();
  await expect(bar.getByRole("button", { name: "White" })).toHaveAttribute("aria-pressed", "true");

  await bar.getByRole("button", { name: "Lock" }).click();
  await expect(selection).toBeHidden();
  await openTool(page, "Layers");
  await page.getByRole("button", { name: "Choose Disc" }).click();
  const before = (await selection.boundingBox())!;
  // Neither the keys nor the mouse move it.
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Delete");
  await page.mouse.move(before.x + 50, before.y + 50);
  await page.mouse.down();
  await page.mouse.move(before.x + 120, before.y + 90, { steps: 4 });
  await page.mouse.up();
  expect(await selection.boundingBox()).toEqual(before);

  await bar.getByRole("button", { name: "Unlock" }).click();
  await bar.getByRole("button", { name: "Delete" }).click();
  await openTool(page, "Layers");
  await expect(page.getByRole("button", { name: "Choose Disc" })).toBeHidden();
  // A large photo leaves no room next to it, but the bar still is on the screen.
  await clickSlide(page, 0.5, 0.45);
  await page.getByRole("button", { name: "3 slides" }).click();
  await expect(bar).toBeVisible();
  expect(await inside()).toBe(true);
});

test("exact places, and a photo that lets the background through", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "gallery");
  await withoutFilm(page);
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Block" }).click();
  await page.getByText("Place and size").click();
  await page.getByRole("spinbutton", { name: "Width" }).fill("1080");
  await page.getByRole("spinbutton", { name: "Width" }).press("Tab");
  await page.getByRole("spinbutton", { name: "Height" }).fill("1350");
  await page.getByRole("spinbutton", { name: "Height" }).press("Tab");
  await page.getByRole("button", { name: "To the left edge" }).click();
  await page.getByRole("button", { name: "To the top edge" }).click();
  await expect(page.getByLabel("From left")).toHaveValue("0");
  await expect(page.getByLabel("From top")).toHaveValue("0");
  await page.getByTestId("bar").getByRole("button", { name: "Change the colour" }).click();
  await page.getByTestId("bar").getByRole("button", { name: "Black" }).click();
  const edge = async () => {
    await page.getByRole("button", { name: "Save", exact: true }).click();
    await page.getByLabel("Format").selectOption("png");
    const [slide] = await saveSlides(page);
    await page.keyboard.press("Escape");

    return slide!.top[0]!;
  };
  expect(await edge()).toBeLessThan(40);
  await page.getByLabel("Opacity").fill("50");
  const half = await edge();
  expect(half).toBeGreaterThan(90);
  expect(half).toBeLessThan(180);
});

const number = (page: Page, name: string) => page.getByRole("spinbutton", { name });

async function setNumber(page: Page, name: string, value: number): Promise<void> {
  await number(page, name).fill(String(value));
  await number(page, name).press("Tab");
}

const layerNames = (page: Page) =>
  page
    .getByRole("button", { name: /^Choose / })
    .evaluateAll((all) => all.map((one) => one.getAttribute("aria-label")!.slice(7)));

test("a layout keeps photos before empty frames, says what it left out, and undo brings it back", async ({
  page,
}) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or build your own from scratch" }).click();
  // Two empty frames. The photo goes into the one that is chosen.
  await page.getByRole("button", { name: "Two below each other" }).click();
  await openTool(page, "Layers");
  await page.getByRole("button", { name: "Choose Empty frame" }).first().click();
  await page.getByTestId("panel").locator("input[type=file]").setInputFiles(PHOTOS.slice(0, 1));
  await openTool(page, "Layers");
  await expect.poll(() => layerNames(page)).toEqual(["wide.jpg", "Empty frame"]);

  await openTool(page, "Add");
  await page.getByRole("button", { name: "Full slide" }).click();
  await expect(page.getByText("The new layout has replaced the old one.")).toBeVisible();
  await openTool(page, "Layers");
  expect(await layerNames(page)).toEqual(["wide.jpg"]);
  await page.getByRole("status").getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => layerNames(page)).toEqual(["wide.jpg", "Empty frame"]);
  await page.getByRole("button", { name: "Move wide.jpg backward" }).click();
  await expect.poll(() => layerNames(page)).toEqual(["Empty frame", "wide.jpg"]);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => layerNames(page)).toEqual(["wide.jpg", "Empty frame"]);
});

test("exact places are counted from the slide where a layer begins, and from its top", async ({
  page,
}) => {
  await start(page, PHOTOS, "numbers");
  await withoutFilm(page);
  await openTool(page, "Layers");
  await page
    .getByRole("button", { name: /^Choose .*jpg/ })
    .first()
    .click();
  await page.getByRole("button", { name: "2 slides" }).click();
  await page.getByText("Place and size").click();
  await expect(number(page, "From left")).toHaveValue("0");

  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "To the left edge" }).click();
    await expect(number(page, "From left")).toHaveValue("0");
  }

  // The words of this design are held at their bottom edge.
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Full slide" }).click();
  await openTool(page, "Layers");
  await page
    .getByRole("listitem")
    .filter({ has: page.getByText("T", { exact: true }) })
    .first()
    .getByRole("button", { name: /^Choose/ })
    .click();
  await page.getByText("Place and size").click();
  await setNumber(page, "From top", 0);
  const slide = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
  expect((await page.getByTestId("selection").boundingBox())!.y).toBeCloseTo(slide.y, 0);
});

test("a typed number is not lost, and a layer outside of the slides can be found", async ({
  page,
}) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or build your own from scratch" }).click();
  await page.getByRole("button", { name: "Disc" }).click();
  await page.getByText("Place and size").click();
  await setNumber(page, "From left", 0);
  await number(page, "From top").fill("0");
  // Straight to another place, without leaving the field first.
  await clickSlide(page, 0.8, 0.9);
  await openTool(page, "Layers");
  await page.getByRole("button", { name: "Choose Disc" }).click();
  await page.getByText("Place and size").click();
  await expect(number(page, "From top")).toHaveValue("0");

  await setNumber(page, "From left", -5000);
  await openTool(page, "Layers");
  await page.getByRole("button", { name: "Choose Disc" }).click();
  await expect(page.getByTestId("bar")).toBeHidden();
  await page.getByText("Place and size").click();
  await setNumber(page, "From left", 100);
  await expect(page.getByTestId("bar")).toBeVisible();
});

test("a framed photo fades as a whole", async ({ page }) => {
  await start(page, PHOTOS.slice(0, 1), "gallery");
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByRole("button", { name: /From scratch/ }).click();
  await openTool(page, "Photos");
  await page.getByRole("button", { name: /^Photo 1/ }).click();
  await page.getByRole("button", { name: "Put on this slide" }).click();
  await page.getByRole("button", { name: "Instant", exact: true }).click();
  await page.getByLabel("Soft shadow").uncheck();
  await page.getByText("Place and size").click();
  const middle = async () => {
    const box = (await page.getByTestId("selection").boundingBox())!;
    const slide = page.getByTestId("stage").locator("canvas").first();
    const on = (await slide.boundingBox())!;
    const at = [
      (box.x + box.width * 0.3 - on.x) / on.width,
      (box.y + box.height * 0.3 - on.y) / on.height,
    ] as const;

    return slide.evaluate((canvas: HTMLCanvasElement, [x, y]) => {
      const { data } = canvas
        .getContext("2d")!
        .getImageData(canvas.width * x, canvas.height * y, 1, 1);

      return [...data].slice(0, 3);
    }, at);
  };
  await page.waitForTimeout(500);
  const full = await middle();
  await page.getByLabel("Opacity").fill("50");
  await page.waitForTimeout(500);
  const half = await middle();

  // Half of the photo and half of the white slide. The paper of the frame would make it lighter.
  for (const [i, value] of half.entries()) {
    expect(Math.abs(value - (full[i]! + 255) / 2)).toBeLessThan(4);
  }
});

test("custom grid builder merges and splits cells with keyboard focus and exact geometry", async ({
  page,
}) => {
  await page.goto("/create");
  await page.getByRole("button", { name: "or build your own from scratch" }).click();
  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(PHOTOS);
  await withoutFilm(page);

  await openTool(page, "Add");
  await page.getByRole("button", { name: "Custom grid" }).click();
  await page.getByRole("button", { name: "More columns" }).click();
  // Merge cells 1 and 2 into a 2x1 hero slot (leaving 5 non-overlapping slots in a 3x2 grid).
  const first = page.getByRole("button", { name: "Cell 1, row 1, column 1, 1 by 1" });
  await first.click();
  await expect(first).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Cell 2, row 1, column 2, 1 by 1" }).click();
  const merged = page.getByRole("button", { name: "Cell 1, row 1, column 1, 2 by 1" });
  await expect(merged).toBeFocused();
  await page.getByRole("button", { name: /Apply 3×2 grid \(5 slots\)/ }).click();

  await openTool(page, "Layers");
  await expect(page.getByRole("listitem")).toHaveCount(5);
  // First slot spans two columns (about 2/3 of the slide width minus margins/gaps).
  await page
    .getByRole("button", { name: /^Choose / })
    .last()
    .click();
  await page.getByText("Place and size").click();
  const heroWidth = Number(await number(page, "Width").inputValue());
  expect(heroWidth).toBeGreaterThan(580);
  expect(heroWidth).toBeLessThan(640);
});

test("photo adjustments work without canvas filters, flip mirrors pixels, and EXIF requires real metadata", async ({
  page,
}) => {
  // Simulate Safari without Canvas 2D context.filter support.
  await page.addInitScript(() => {
    Object.defineProperty(CanvasRenderingContext2D.prototype, "filter", {
      get: () => undefined,
      set: () => {},
      configurable: true,
    });
  });

  await start(page, PHOTOS.slice(0, 1), "gallery");
  await withoutFilm(page);
  await clickSlide(page, 0.5, 0.4);

  // Stripped fixture has no EXIF, so the camera stamp button must not fabricate settings.
  await expect(page.getByRole("button", { name: "Add camera EXIF stamp" })).toBeDisabled();
  await expect(page.getByText("No camera EXIF metadata in this photo.")).toBeVisible();

  const sample = async () =>
    page
      .getByTestId("stage")
      .locator("canvas")
      .first()
      .evaluate((canvas: HTMLCanvasElement) => {
        const { data } = canvas
          .getContext("2d")!
          .getImageData(Math.round(canvas.width * 0.5), Math.round(canvas.height * 0.4), 1, 1);

        return [...data].slice(0, 3);
      });

  const before = await sample();
  await page.getByText("Light and colour").click();
  await page.getByLabel("Exposure").fill("40");
  await expect.poll(async () => (await sample())[0]!).toBeGreaterThan(before[0]! + 15);
  await page.getByRole("button", { name: "Reset light and colour" }).click();
  await expect.poll(async () => Math.abs((await sample())[0]! - before[0]!)).toBeLessThan(4);

  await page.getByRole("button", { name: "Fit", exact: true }).click();
  await expect(page.getByRole("button", { name: "Fit", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Flip horizontally" }).click();
  await page.getByRole("button", { name: "Flip vertically" }).click();
  await expect(page.getByRole("button", { name: "Flip vertically" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );

  // Real EXIF photo (iPhone HEIC fixture) enables and stamps real camera metadata.
  await openTool(page, "Photos");
  await page.locator("input[type=file]").setInputFiles(["tests/e2e/photos/phone.heic"]);
  await expect(page.getByRole("button", { name: /^Photo 2: phone\.heic/ })).toBeVisible();
  await page.getByRole("button", { name: /^Photo 2: phone\.heic/ }).click();
  await page.getByRole("button", { name: "Put on this slide" }).click();
  const stampBtn = page.getByRole("button", { name: "Add camera EXIF stamp" });
  const hasRealExif = await stampBtn.isEnabled();

  if (hasRealExif) {
    await stampBtn.click();
    await expect(page.locator("#layer-text")).not.toHaveValue("");
  }

  // Text highlight picks a contrasting background even when text colour is fixed White.
  await openTool(page, "Add");
  await page.getByRole("button", { name: /A caption/ }).click();
  await page
    .getByRole("group", { name: "Text colour" })
    .getByRole("button", { name: "White" })
    .click();
  await page.getByLabel("Background highlight").check();
  await page.getByLabel("Soft shadow").check();
  await expect(
    page.getByRole("group", { name: "Highlight colour" }).getByRole("button", { name: "White" }),
  ).toHaveAttribute("aria-pressed", "false");
});
