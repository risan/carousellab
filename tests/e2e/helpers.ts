import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";

export const PHOTOS = ["wide", "tall", "cups"].map((name) => `tests/e2e/photos/${name}.jpg`);
const POLICY = /Content-Security-Policy: (.*)/.exec(readFileSync("public/_headers", "utf8"))![1]!;

/** Every page gets the policy of the real site. Errors and requests to other sites fail the test. */
export const test = base.extend<{ allowed: RegExp }>({
  allowed: [/^$/, { option: true }],
  page: async ({ page, baseURL, allowed }, use) => {
    const problems: string[] = [];
    page.on("pageerror", (error) => problems.push(error.message));
    page.on("console", (message) => {
      if (message.type() === "error" && !allowed.test(message.text())) {
        problems.push(message.text());
      }
    });
    page.on("request", (request) => {
      if (!/^(blob|data):/.test(request.url()) && !request.url().startsWith(baseURL!)) {
        problems.push(`Request to ${request.url()}`);
      }
    });
    await page.route("**/*", async (route) => {
      if (route.request().resourceType() !== "document") {
        return route.fallback();
      }

      const response = await route.fetch();
      await route.fulfill({
        response,
        headers: { ...response.headers(), "content-security-policy": POLICY },
      });
    });
    await use(page);
    expect(problems).toEqual([]);
  },
});

export { expect };

export async function start(page: Page, files = PHOTOS, design = "gallery"): Promise<void> {
  await page.goto(`/create?design=${design}`);
  await page.locator("input[type=file]").setInputFiles(files);
  await expect(page.getByTestId("stage")).toBeVisible();
}

export const openTool = (page: Page, name: string) =>
  page.getByRole("navigation").getByRole("button", { name }).click();

/** Most tests do not need film, which is slow without a graphics card. */
export async function withoutFilm(page: Page): Promise<void> {
  await openTool(page, "Film");
  await page.getByRole("button", { name: "No film" }).click();
}

/** Clicks on a place of the first slide, as shares of its width and height. */
export async function clickSlide(page: Page, x: number, y: number): Promise<void> {
  const box = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
  await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
}

/** The saved slides as size and as the colours of their left and right edges. */
export const savedSlides = (page: Page) =>
  page.getByTestId("saved").evaluate(async (element) =>
    Promise.all(
      [...element.querySelectorAll("img")].map(async (image) => {
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d")!;
        context.drawImage(image, 0, 0);
        const column = (x: number) => [...context.getImageData(x, 0, 1, canvas.height).data];

        return {
          size: `${canvas.width}x${canvas.height}`,
          left: column(0),
          right: column(canvas.width - 1),
        };
      }),
    ),
  );

/** Checks that slides next to each other are one picture: at a fold, both edges look almost the same. */
export async function expectFolds(page: Page): Promise<void> {
  const slides = await savedSlides(page);

  for (const [i, { left }] of slides.entries()) {
    if (i > 0) {
      const { right } = slides[i - 1]!;
      const difference = left.reduce((sum, v, at) => sum + Math.abs(v - right[at]!), 0);
      expect(difference / left.length, `fold ${i}`).toBeLessThan(9);
    }
  }
}
