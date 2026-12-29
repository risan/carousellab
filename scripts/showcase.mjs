// Draws the pictures of the home page with the real editor code. Needs `npm run dev -- --port 4391` in another terminal.
// `npm run showcase -- gallery receipt` draws only those designs, and `-- icons` only the icons.
import { writeFile, mkdir } from "node:fs/promises";
import { chromium } from "@playwright/test";

const ADDRESS = "http://localhost:4391";
const SCENES = {
  lowercase: "seed=2&photos=9&when=May+2026&title=meanwhile",
  midnight: "seed=2&photos=11&when=May+2026&title=still+awake",
  atelier: "seed=1&photos=9&when=May+2026&title=Quiet+hours",
  zine: "seed=1&photos=9&when=May+2026&title=Issue+01",
  runway: "seed=1&photos=9&when=May+2026&title=Lookbook",
  daybook: "seed=1&photos=9&when=May+2026&title=Field+notes",
  chronicle: "seed=1&photos=9&when=May+2026&title=DISPATCH",
  receipt: "seed=2&photos=9&when=May+2026&title=No+refunds",
  booth: "seed=1&photos=16&when=May+2026&title=take+four",
  numbers: "seed=1&photos=10&when=May+2026&title=in+no+order",
  scrapbook: "seed=2&photos=9&title=Lisbon+in+May&when=May+2026",
  gallery: "photos=8&title=Works+on+paper&when=May+2026",
  issue: "seed=1&photos=9&title=Off+hours&when=May+2026",
  longview: "seed=1&photos=6&when=May+2026",
  instants: "seed=1&photos=9&title=fridge+door&when=May+2026",
  loud: "seed=1&photos=8&title=Go+outside&when=May+2026",
  contact: "seed=1&photos=14&when=May+2026",
  postcards: "seed=1&photos=8&title=Par+avion&when=May+2026",
  index: "seed=1&photos=10&when=May+2026",
  stills: "seed=1&photos=7&when=May+2026",
  "grid-photo": "photos=1",
  "grid-editorial": "photos=4&title=Volume+One&when=May+2026",
  "grid-arches": "photos=6&title=Sunlit+rooms&when=May+2026",
  "grid-contact": "photos=9&when=May+2026",
  "grid-stamps": "photos=6&title=Par+avion&when=May+2026",
  "grid-checkers": "photos=9&title=meanwhile&when=May+2026",
  "grid-collage": "photos=9",
  "grid-poster": "names=lighthouse&title=Go+outside&when=May+2026",
};
const FILMS = ["", "kodak_portra_400", "kodak_kodachrome_64", "cinestill_800t", "kodak_tri_x_400"];
const asked = process.argv.slice(2);
const isIcons = asked[0] === "icons";
const names = isIcons ? [] : asked.length ? [...asked] : Object.keys(SCENES);
await mkdir("public/designs", { recursive: true });
const browser = await chromium.launch({
  // Uses the graphics card, also inside of WSL. Without one, each design takes half a minute.
  args: ["--use-angle=gl-egl", "--ignore-gpu-blocklist"],
  env: { ...process.env, GALLIUM_DRIVER: "d3d12" },
});

async function work() {
  const page = await browser.newPage();

  for (let name = names.shift(); name; name = names.shift()) {
    const isGrid = name.startsWith("grid-");
    const scale = isGrid ? 0.2 : 0.42;
    await page.goto(
      `${ADDRESS}/showcase?design=${name}&film=1&scale=${scale}&slides=6&${SCENES[name]}`,
    );
    await page.locator("body[data-ready]").waitFor({ timeout: 300_000 });
    const { data, width } = await page.evaluate(
      ({ scale, isGrid }) => {
        const canvas = document.querySelector("canvas");
        const context = canvas.getContext("2d");
        const slide = 1080 * scale;
        // Thin lines show where one slide ends.
        context.setTransform(1, 0, 0, 1, 0, 0);
        context.fillStyle = isGrid ? "white" : "rgb(255 255 255 / 0.65)";

        for (let x = slide; x < canvas.width - 2; x += slide) {
          context.fillRect(Math.round(x), 0, 2, canvas.height);
        }

        for (let y = 1440 * scale; isGrid && y < canvas.height - 2; y += 1440 * scale) {
          context.fillRect(0, Math.round(y), canvas.width, 2);
        }

        return { data: canvas.toDataURL("image/webp", 0.8).split(",")[1], width: canvas.width };
      },
      { scale, isGrid },
    );
    const file = Buffer.from(data, "base64");
    await writeFile(`public/designs/${name}.webp`, file);
    console.log(name, width, Math.round(file.length / 1024), "KB");
  }
}

/** One photo in five parts, each on another film. */
async function drawFilms() {
  const page = await browser.newPage();
  await page.goto(`${ADDRESS}/licenses`);
  const data = await page.evaluate(async (films) => {
    const { developPhoto } = await import("/src/lib/darkroom.ts");
    const blob = await (await fetch("/samples/cove.jpg")).blob();
    const canvas = document.createElement("canvas");
    canvas.width = 1600;
    canvas.height = 800;
    const context = canvas.getContext("2d");

    for (const [i, film] of films.entries()) {
      const look = { strength: 100, grain: 60 };
      const picture = film
        ? await developPhoto(blob, "1", film, look, 1440)
        : await createImageBitmap(blob);
      const [part, width] = [picture.width / films.length, canvas.width / films.length];
      const height = picture.width / 2;
      const top = (picture.height - height) / 2;
      context.drawImage(picture, i * part, top, part, height, i * width, 0, width, 800);
    }

    return canvas.toDataURL("image/webp", 0.82).split(",")[1];
  }, FILMS);
  await writeFile("public/designs/films.webp", Buffer.from(data, "base64"));
}

/** The picture for links in chats, and the icons for phones. */
async function drawIcons() {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(ADDRESS, { waitUntil: "networkidle" });
  await page.addStyleTag({
    content:
      "header nav, header .btn, section .btn, section p { display: none } header { zoom: 1.7; padding-left: 22px }",
  });
  await page.screenshot({ path: "public/share.jpg", type: "jpeg", quality: 88 });

  for (const [name, size] of [
    ["apple-touch-icon", 180],
    ["icon-512", 512],
  ]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<body style="margin:0;display:grid;place-items:center;height:100vh;background:#f9cdd8"><img src="${ADDRESS}/icon.svg" width="${size * 0.7}">`,
    );
    await page.locator("img").evaluate((image) => image.decode());
    await page.screenshot({ path: `public/${name}.png` });
  }
}

await Promise.all([work(), work()]);

if (asked.length === 0) {
  await drawFilms();
}

if (asked.length === 0 || isIcons) {
  await drawIcons();
}

await browser.close();
