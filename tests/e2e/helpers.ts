import { readFileSync } from "node:fs";
import { test as base, expect, type Page } from "@playwright/test";

export const PHOTOS = ["wide", "tall", "cups"].map((name) => `tests/e2e/photos/${name}.jpg`);
const POLICY = /Content-Security-Policy: (.*)/.exec(readFileSync("public/_headers", "utf8"))![1]!;

/** Every page gets the policy of the real site. Errors and requests to other sites fail the test. */
export const test = base.extend<{ allowed: RegExp }>({
  allowed: [/^$/, { option: true }],
  page: async ({ page, baseURL, allowed }, use) => {
    const problems: string[] = [];
    // Also for the other tabs of a test.
    page.context().on("weberror", (error) => problems.push(error.error().message));
    page.context().on("console", (message) => {
      if (message.type() === "error" && !allowed.test(message.text())) {
        problems.push(message.text());
      }
    });
    await page.context().route("**/*", async (route) => {
      const url = new URL(route.request().url());

      // Stopped before it leaves, so a test never reaches a real service.
      if (url.origin !== new URL(baseURL!).origin && !/^(blob|data):$/.test(url.protocol)) {
        problems.push(`Request to ${url}`);

        return route.abort();
      }

      // The policy of the page also stops these when they are redirected to another site.
      if (route.request().resourceType() !== "document") {
        return route.continue();
      }

      const response = await route.fetch({ maxRedirects: 0 });

      // The next address would not be checked.
      if (response.headers().location) {
        problems.push(`Redirect from ${url}`);

        return route.abort();
      }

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

/** Changes the stored project, to test with one that an earlier version could have made. */
export async function changeStored(page: Page, change: object): Promise<void> {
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
}

/** Clicks on a place of the first slide, as shares of its width and height. */
export async function clickSlide(page: Page, x: number, y: number): Promise<void> {
  const box = (await page.getByTestId("stage").locator("canvas").first().boundingBox())!;
  await page.mouse.click(box.x + box.width * x, box.y + box.height * y);
}

/** Makes the slides in the open dialog and reads them: their size, and the colours of their edges. */
export async function saveSlides(page: Page) {
  await page.getByRole("button", { name: /^Make the (slides|posts)$/ }).click();
  await expect(page.getByTestId("saved")).toBeVisible({ timeout: 45_000 });

  return page.getByTestId("saved").evaluate(async (element) => {
    const slides = [];

    for (const link of element.querySelectorAll("a")) {
      const picture = await createImageBitmap(await (await fetch(link.href)).blob());
      const canvas = document.createElement("canvas");
      canvas.width = picture.width;
      canvas.height = picture.height;
      const context = canvas.getContext("2d")!;
      context.drawImage(picture, 0, 0);
      const read = (x: number, y: number, w: number, h: number) =>
        [...context.getImageData(x, y, w, h).data].filter((_, i) => i % 4 < 3);
      slides.push({
        size: `${canvas.width}x${canvas.height}`,
        name: link.download,
        left: read(0, 0, 1, canvas.height),
        right: read(canvas.width - 1, 0, 1, canvas.height),
        top: read(0, 0, canvas.width, 1),
        bottom: read(0, canvas.height - 1, canvas.width, 1),
      });
    }

    return slides;
  });
}

/** Checks that slides next to each other are one picture: at a fold, both edges look almost the same. */
export function expectFolds(slides: { left: number[]; right: number[] }[]): void {
  for (const [i, { left }] of slides.entries()) {
    if (i > 0) {
      expectSame(slides[i - 1]!.right, left, `fold ${i}`);
    }
  }
}

export function expectSame(a: number[], b: number[], name: string): void {
  const red = a.filter((_, at) => at % 3 === 0);
  // Two edges of one plain colour would also be the same.
  expect(Math.max(...red) - Math.min(...red), name).toBeGreaterThan(10);
  const difference = a.reduce((sum, v, at) => sum + Math.abs(v - b[at]!), 0);
  expect(difference / a.length, name).toBeLessThan(12);
}
