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
