import { devices } from "@playwright/test";
import { PHOTOS, expect, openTool, start, test } from "./helpers";

test("the home page leads to every design", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Browsers keep the pictures, so each address has to say which version it is.
  await expect(page.locator("img[src^='/designs/']:not([src*='.webp?v='])")).toHaveCount(0);
  const missing = await page.evaluate(async () => {
    const urls = [...document.querySelectorAll("img")].map(({ src }) => src);
    const links = [...document.querySelectorAll<HTMLAnchorElement>("footer a[href^='/']")];
    const all = [...urls, ...links.map(({ href }) => href)];
    const answers = await Promise.all(all.map((url) => fetch(url)));

    return answers.filter(({ ok }) => !ok).map(({ url }) => url);
  });
  expect(missing).toEqual([]);
  // Category tabs support keyboard navigation and reveal arrows once lazy images load.
  const editorial = page.getByRole("tab", { name: "Editorial" });
  await editorial.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Minimal" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: "Scroll Chronicle right" })).toBeVisible();
  await page.keyboard.press("Home");
  await expect(editorial).toHaveAttribute("aria-selected", "true");
  await page.getByRole("link", { name: "Use the design Midnight" }).click();
  await page.locator("input[type=file]").setInputFiles(PHOTOS);
  await expect(page.locator("[data-design=midnight]")).toHaveAttribute("aria-pressed", "true");
});

test.describe("on a phone", () => {
  const { defaultBrowserType: _, ...phone } = devices["iPhone SE"];
  test.use(phone);

  test("pages fit the screen, and a tap selects", async ({ page }) => {
    const isTooWide = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
    await page.goto("/");
    expect(await isTooWide()).toBe(false);
    await start(page, PHOTOS, "scrapbook");
    expect(await isTooWide()).toBe(false);
    const save = (await page.getByRole("button", { name: "Save", exact: true }).boundingBox())!;
    expect(save.x + save.width).toBeLessThanOrEqual(phone.viewport.width);

    const slide = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
    await page.touchscreen.tap(slide.x + slide.width / 2, slide.y + slide.height * 0.4);
    await expect(page.getByTestId("selection")).toBeVisible();
    await openTool(page, "Photos");
    await expect(page.getByTestId("selection")).toBeHidden();
  });

  test("a slide is drawn when the browser reports two changes at once", async ({ page }) => {
    await page.addInitScript(() => {
      const Original = window.IntersectionObserver;
      window.IntersectionObserver = class extends Original {
        constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          super(
            (entries, observer) =>
              tell(
                [
                  { ...entries[0]!, isIntersecting: false } as IntersectionObserverEntry,
                  ...entries,
                ],
                observer,
              ),
            options,
          );
        }
      };
    });
    await start(page);
    const { deviceScaleFactor } = phone;
    const canvas = page.getByTestId("stage").locator("canvas").first();
    const { width } = (await canvas.boundingBox())!;
    await expect(canvas).toHaveAttribute(
      "width",
      String(Math.round(width * Math.min(deviceScaleFactor, 2))),
    );
  });

  test("two fingers resize a photo, also when one is next to it", async ({ page }) => {
    await start(page, PHOTOS, "scrapbook");
    const slide = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
    const [x, y] = [slide.x + slide.width / 2, slide.y + slide.height * 0.4];
    await page.touchscreen.tap(x, y);
    const selection = page.getByTestId("selection");
    const before = (await selection.boundingBox())!;
    const touch = await page.context().newCDPSession(page);
    const send = (type: "touchStart" | "touchMove" | "touchEnd", points: [number, number][]) =>
      touch.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: points.map(([px, py], id) => ({ x: px, y: py, id })),
      });
    const second = before.y + before.height + 25;
    await send("touchStart", [[x, y]]);
    await send("touchStart", [
      [x, y],
      [x, second],
    ]);

    for (const step of [10, 20, 30, 40]) {
      await send("touchMove", [
        [x, y],
        [x, second + step],
      ]);
    }

    await send("touchEnd", []);
    const { height } = (await selection.boundingBox())!;
    expect(height).toBeGreaterThan(before.height * 1.2);
  });
});
