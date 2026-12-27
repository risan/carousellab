// For example /showcase?design=gallery&seed=2&format=square&photos=14&film=1&scale=0.3
import { Darkroom } from "../src/lib/darkroom";
import { DESIGNS, gridOf, plan, planGrid, whenOf } from "../src/lib/designs";
import { toBlob } from "../src/lib/canvas";
import { loadFonts } from "../src/lib/fonts";
import { WIDTH, heightOf } from "../src/lib/formats";
import { PALETTES, type PaletteId } from "../src/lib/palettes";
import { decode, readPhoto } from "../src/lib/photos";
import { drawPart } from "../src/lib/render";
import { SAMPLES, loadSamples } from "../src/lib/samples";
import type { Doc, FormatId } from "../src/lib/types";

const query = new URLSearchParams(location.search);
const id = query.get("design");
const grid = gridOf(id ?? "");
const carousel = DESIGNS.find((entry) => entry.id === id) ?? DESIGNS[0]!;
const design = grid ?? carousel;
const rows = Number(query.get("rows") ?? 3);
const seed = Number(query.get("seed") ?? 1);
const format = (query.get("format") ?? "portrait") as FormatId;
const scale = Number(query.get("scale") ?? 0.3);
const names = query.get("names")?.split(",") ?? SAMPLES.slice(0, Number(query.get("photos") ?? 14));
/** Smaller photos develop much faster, and are still sharp enough for these pictures. */
async function shrink(file: File): Promise<File> {
  const bitmap = await decode(file, 1000);
  const small = document.createElement("canvas");
  small.width = bitmap.width;
  small.height = bitmap.height;
  small.getContext("2d")!.drawImage(bitmap, 0, 0);

  return new File([await toBlob(small, "jpeg", 0.95)], file.name, { type: "image/jpeg" });
}

const files = await Promise.all((await loadSamples(names)).map(shrink));
const photos = await Promise.all(files.map(readPhoto));
const metas = photos.map(({ meta }, i) =>
  query.has("dates") ? { ...meta, date: `2026-06-${String(i + 5).padStart(2, "0")}` } : meta,
);
const title = query.get("title") ?? design.titles[seed % design.titles.length]!;
const words = { title, when: query.get("when") ?? whenOf(metas) };
const result = grid
  ? planGrid({ design: grid, photos: metas, words, rows, seed })
  : plan({ design: carousel, photos: metas, words, format, seed });
const film = { id: query.has("film") ? design.film : "", strength: 100, grain: 60 };
const doc: Doc = {
  version: 1,
  id: "showcase",
  design: design.id,
  title,
  seed,
  format,
  film,
  palette: PALETTES[(query.get("palette") ?? design.palette) as PaletteId].colors,
  slides: result.slides,
  rows: grid && rows,
  layers: result.layers,
  backdrop: design.backdrop,
  photos: metas.map(({ id }) => id),
  ownTitle: false,
  ownFilm: false,
  touched: false,
  updated: 0,
};
const count = Math.min(result.slides, Number(query.get("slides") ?? 20));
const canvas = document.createElement("canvas");
canvas.width = WIDTH * scale * count;
canvas.height = heightOf(doc) * scale;
canvas.style.display = "block";
document.body.append(canvas);
await loadFonts(doc.layers.filter((layer) => layer.type === "text"));

const get = (photo: string, id: string) => darkroom.get(photo, id, film);
let drawings = 0;
const draw = () => {
  drawings++;
  drawPart(canvas.getContext("2d")!, doc, { get, small: get }, { from: 0, count, scale });
};
const darkroom = new Darkroom((id) => photos.find(({ meta }) => meta.id === id)?.blob, draw);
draw();

// Ready when no new picture has arrived for a while.
let before = 0;
setInterval(() => {
  if (drawings > 1 && drawings === before && darkroom.progress.waiting === 0) {
    document.body.dataset.ready = String(result.slides);
  }

  before = drawings;
}, 700);
