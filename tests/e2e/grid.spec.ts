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
  await expect(page.getByRole("button", { name: "Open Nine tiles" })).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Open Nine tiles" }).click();
  await expect(page.getByText("6 posts. The lines show")).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  expect(await saveSlides(page)).toHaveLength(6);
});

test("carousels of the first version stay carousels, also when they look a bit like a grid", async ({
  page,
}) => {
  await start(page, PHOTOS, "scrapbook");
  await withoutFilm(page);
  await page.getByRole("button", { name: "Back to all projects" }).click();
  const open = page.getByRole("button", { name: /^Open / });

  // That version took any design from the address, and it kept rows that it did not know.
  for (const change of [{ design: "grid-photo" }, { design: "scrapbook", rows: 3 }]) {
    await expect(open).toBeVisible();
    await page.evaluate(
      (value) =>
        new Promise<void>((done) => {
          indexedDB.open("carousel-lab").onsuccess = ({ target }) => {
            const db = (target as IDBOpenDBRequest).result;
            const transaction = db.transaction("projects", "readwrite");
            const store = transaction.objectStore("projects");
            store.getAll().onsuccess = (event) => {
              const [project] = (event.target as IDBRequest).result;
              Object.assign(project.doc, value);
              store.put(project);
            };
            transaction.oncomplete = () => {
              db.close();
              done();
            };
          };
        }),
      change,
    );
    await page.reload();
    await open.click();
    await page.getByRole("button", { name: "Shuffle" }).click();
    await expect(
      page.getByRole("button", { name: "Add an empty slide after slide 1", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Back to all projects" }).click();
  }
});

test("says what a new design has replaced, and that photos are left out", async ({ page }) => {
  await start(page, PHOTOS, "grid-collage");
  await withoutFilm(page);
  await openTool(page, "Add");
  await page.getByRole("button", { name: "Heart" }).click();
  await openTool(page, "Design");
  await page.locator("[data-design=grid-poster]").click();
  await expect(
    page.getByText(
      "The new design has replaced your changes. This design shows fewer photos, so 2",
    ),
  ).toBeVisible();
});

test("a new film strip fits into one row of posts", async ({ page }) => {
  await start(page, PHOTOS, "grid-collage");
  await withoutFilm(page);
  await openTool(page, "Design");
  await page.getByRole("button", { name: "3 posts" }).click();
  const canvas = page.getByTestId("stage").locator("canvas");
  const [first, last] = [
    (await canvas.first().boundingBox())!,
    (await canvas.last().boundingBox())!,
  ];

  for (const name of ["Film strip", "Add a photo frame"]) {
    await openTool(page, "Add");
    await page.getByRole("button", { name }).click();
    const box = (await page.getByTestId("selection").boundingBox())!;
    expect(box.x).toBeGreaterThan(first.x);
    expect(box.y).toBeGreaterThan(first.y);
    expect(box.x + box.width).toBeLessThan(last.x + last.width);
    expect(box.y + box.height).toBeLessThan(first.y + first.height);
  }
});

test.describe("on a phone", () => {
  const { defaultBrowserType: _, ...phone } = devices["iPhone SE"];
  test.use(phone);

  test("the whole grid is on the screen", async ({ page }) => {
    await start(page, PHOTOS, "grid-collage");

    for (const [width, height] of [
      [320, 568],
      [568, 320],
      [768, 1024],
    ] as const) {
      await page.setViewportSize({ width, height });

      for (const canvas of await page.getByTestId("stage").locator("canvas").all()) {
        await expect(canvas).toBeInViewport({ ratio: 1 });
      }
    }
  });

  test("a finger moves a small drawing, and does not resize it", async ({ page }) => {
    await start(page, PHOTOS, "grid-collage");
    await openTool(page, "Add");
    await page.getByRole("button", { name: "Heart" }).click();
    const selection = page.getByTestId("selection");
    const before = (await selection.boundingBox())!;
    expect(before.width).toBeLessThan(40);
    const [x, y] = [before.x + before.width / 2, before.y + before.height / 2];
    const touch = await page.context().newCDPSession(page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", at?: [number, number]) =>
      touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: at ? [{ x: at[0], y: at[1] }] : [],
      });
    await send("touchStart", [x, y]);

    for (const step of [10, 20, 30]) {
      await send("touchMove", [x + step, y]);
    }

    await send("touchEnd");
    const after = (await selection.boundingBox())!;
    expect(after.x).toBeGreaterThan(before.x + 15);
    expect(after.width).toBeCloseTo(before.width, 1);
  });
});
