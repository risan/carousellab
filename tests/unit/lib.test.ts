import { describe, expect, test } from "vitest";
import { contrast, mainColors, palettesFrom } from "../../src/lib/color";
import { followPhoto } from "../../src/lib/designs";
import { nameFiles } from "../../src/lib/export";
import { focusOf, panPhoto, photoPlacement, sourceRect } from "../../src/lib/focus";
import { FORMATS, changeFormat, partsOf } from "../../src/lib/formats";
import { layerAt } from "../../src/lib/geometry";
import {
  GRID_LAYOUTS,
  LAYOUTS,
  customLayout,
  gridCells,
  mergeCells,
  placesOf,
  splitCell,
} from "../../src/lib/layouts";
import { DRAWINGS } from "../../src/lib/marks";
import { PALETTES } from "../../src/lib/palettes";
import { formatExif, formatShutter } from "../../src/lib/photos";
import type { Doc, Layer, MarkLayer, PhotoLayer, TextLayer } from "../../src/lib/types";
import { photo } from "./photo";

const mark = (options: Partial<MarkLayer>): MarkLayer => ({
  id: "mark",
  type: "mark",
  mark: "disc",
  color: "ink",
  x: 0,
  y: 0,
  w: 100,
  h: 100,
  rot: 0,
  ...options,
});

describe("colours", () => {
  test("text is readable on every palette", () => {
    for (const { name, colors } of Object.values(PALETTES)) {
      expect(contrast(colors.paper, colors.ink), name).toBeGreaterThan(4.5);
    }
  });

  test("text is readable on palettes from any photo", () => {
    const sets = [["#000000"], ["#ffffff"], ["#ff0000", "#00ff00"], ["#ffff00"], ["#0000ff"]];

    for (const colors of sets) {
      for (const { name, palette } of palettesFrom(colors)) {
        expect(contrast(palette.paper, palette.ink), `${name} ${colors}`).toBeGreaterThan(4.5);
      }
    }
  });

  test("the most common colour comes first", () => {
    const blue = Array.from({ length: 30 }, () => [20, 40, 200, 255]);
    const red = Array.from({ length: 10 }, () => [200, 20, 20, 255]);
    const [first, second] = mainColors(new Uint8ClampedArray([...blue, ...red].flat()), 2);

    expect(first).toBe("#1428c8");
    expect(second).toBe("#c81414");
  });
});

describe("focus", () => {
  test("keeps the subject in the frame", () => {
    const wide = { ...photo("a", [3000, 1000]), columns: Array.from({ length: 16 }, () => 0) };
    wide.columns[14] = 1;
    const focus = focusOf(wide, 1);
    const { x, w } = sourceRect({ width: 3000, height: 1000 }, 1, { ...focus, zoom: 1 });

    expect(x).toBeLessThan((14 / 16) * 3000);
    expect(x + w).toBeGreaterThan((15 / 16) * 3000 - 1);
  });

  test("never shows more than the photo", () => {
    for (const shape of [0.3, 1, 4]) {
      for (const at of [0, 1]) {
        const { x, y, w, h } = sourceRect({ width: 800, height: 600 }, shape, {
          fx: at,
          fy: at,
          zoom: 1.5,
        });

        expect(w / h).toBeCloseTo(shape);
        expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
        expect(x + w).toBeLessThanOrEqual(800.001);
        expect(y + h).toBeLessThanOrEqual(600.001);
      }
    }
  });
});

test("ready places for photos stay on the slide and never lie on each other", () => {
  const area = { x: 1080, y: 0, w: 1080, h: 1350 };

  for (const layout of [
    ...LAYOUTS,
    ...GRID_LAYOUTS,
    customLayout(3, 2, 48, 24),
    customLayout(3, 3, 60, 24, [
      [0, 0, 2, 2],
      [2, 0, 1, 1],
      [2, 1, 1, 1],
      [0, 2, 3, 1],
    ]),
  ]) {
    const places = placesOf(layout, area);

    for (const [i, { x, y, w, h }] of places.entries()) {
      expect(x, layout.name).toBeGreaterThanOrEqual(area.x + layout.margin - 0.01);
      expect(y, layout.name).toBeGreaterThanOrEqual(layout.margin - 0.01);
      expect(x + w, layout.name).toBeLessThanOrEqual(area.x + area.w - layout.margin + 0.01);
      expect(y + h, layout.name).toBeLessThanOrEqual(area.h - layout.margin + 0.01);

      for (const other of places.slice(i + 1)) {
        const isApart =
          x + w <= other.x + 0.01 ||
          other.x + other.w <= x + 0.01 ||
          y + h <= other.y + 0.01 ||
          other.y + other.h <= y + 0.01;
        expect(isApart, layout.name).toBe(true);
      }
    }
  }
});

test("camera EXIF formats zoom lenses, prime lenses, and exact shutter speeds", () => {
  expect(
    formatExif({
      camera: "FUJIFILM X100V",
      lens: "23mm f/2",
      focal: "23mm",
      aperture: "f/2",
      shutter: "1/500s",
      iso: 400,
    }),
  ).toBe("FUJIFILM X100V · 23mm f/2 · f/2 · 1/500s · ISO 400");
  // Zoom ranges keep the actual capture focal length.
  expect(formatExif({ lens: "24-70mm f/2.8", focal: "70mm" })).toBe("24-70mm f/2.8 · 70mm");
  expect(formatExif({ lens: "18-135mm", focal: "35mm" })).toBe("18-135mm · 35mm");
  expect(formatExif({ lens: "50mm f/1.4" })).toBe("50mm f/1.4");
  expect(formatExif({ focal: "50mm", aperture: "f/1.8" })).toBe("50mm · f/1.8");
  expect(formatExif(undefined)).toBe("");

  expect(formatShutter(1 / 3)).toBe("1/3s");
  expect(formatShutter(0.35)).toBe("0.35s");
  expect(formatShutter(0.8)).toBe("0.8s");
  expect(formatShutter(0.6)).toBe("0.6s");
  expect(formatShutter(0.25)).toBe("1/4s");
  expect(formatShutter(1 / 500)).toBe("1/500s");
  expect(formatShutter(2)).toBe("2s");
});

test("photo placement and panning stay aligned across cover, contain, flip and rotation", () => {
  const inner = { x: 0, y: 0, w: 400, h: 400 };
  const wide = { width: 800, height: 400 };

  // Contain mode: 2:1 photo fits at 400x200, so vertical dragging moves it down with the pointer.
  const contain = { fx: 0.5, fy: 0.5, zoom: 1, rot: 0, fit: "contain" as const };
  const movedDown = panPhoto(contain, wide, inner, 0, 50);
  expect(movedDown.fx).toBe(0.5);
  expect(movedDown.fy).toBeCloseTo(0.75);
  const { dest } = photoPlacement(wide, inner, { ...contain, ...movedDown });
  expect(dest.y).toBeCloseTo(150);

  // Contain mode zoomed in so photo overflows horizontally: dragging right shifts dest right.
  const zoomed = { fx: 0.5, fy: 0.5, zoom: 2, rot: 0, fit: "contain" as const };
  const before = photoPlacement(wide, inner, zoomed).dest.x;
  const panned = panPhoto(zoomed, wide, inner, 40, 0);
  const after = photoPlacement(wide, inner, { ...zoomed, ...panned }).dest.x;
  expect(after - before).toBeCloseTo(40);

  // Cover mode flipped horizontally reverses source crop movement so visual image follows pointer.
  const normal = panPhoto({ fx: 0.5, fy: 0.5, zoom: 1, rot: 0 }, wide, inner, 40, 0);
  const flipped = panPhoto({ fx: 0.5, fy: 0.5, zoom: 1, rot: 0, flipX: true }, wide, inner, 40, 0);
  expect(normal.fx).toBeLessThan(0.5);
  expect(flipped.fx).toBeGreaterThan(0.5);

  // Rotated 90deg cover mode: dragging vertically moves along the photo's horizontal axis.
  const rotated = panPhoto({ fx: 0.5, fy: 0.5, zoom: 1, rot: 90 }, wide, inner, 0, 40);
  expect(rotated.fx).toBeLessThan(0.5);
});

test("automatic EXIF stamps update on swap, drop when EXIF disappears, and respect manual edits", () => {
  const a = { ...photo("a", [1000, 1000]), exif: { camera: "Leica M6", iso: 400 } };
  const b = { ...photo("b", [1000, 1000]), exif: { camera: "Nikon FM2", iso: 200 } };
  const stripped = photo("c", [1000, 1000]);
  const stamp = (text: string): TextLayer => ({
    id: "stamp",
    type: "text",
    text,
    x: 0,
    y: 0,
    w: 400,
    rot: 0,
    font: "mono",
    size: 32,
    color: "ink",
    align: "center",
    leading: 1.2,
    tracking: 0,
    caps: true,
    anchor: "top",
    lines: 1,
    follows: { frame: "f1", exif: true },
  });

  const layers: Layer[] = [stamp("Leica M6 · ISO 400")];
  followPhoto(layers, "f1", a, b);
  expect((layers[0] as TextLayer).text).toBe("Nikon FM2 · ISO 200");

  // Bound stamps update even if the previous photo had unrecovered metadata, and hold while recovery is pending.
  const stale: Layer[] = [stamp("Old settings")];
  followPhoto(stale, "f1", stripped, b, true);
  expect((stale[0] as TextLayer).text).toBe("Nikon FM2 · ISO 200");
  followPhoto(stale, "f1", b, stripped, true);
  expect(stale).toHaveLength(1);

  // Replacing with a stripped photo removes the bound auto-stamp once metadata is known absent.
  followPhoto(layers, "f1", b, stripped);
  expect(layers).toHaveLength(0);

  // Manually detached text (follows deleted on user edit) is preserved across swaps.
  const edited: Layer[] = [{ ...stamp("My custom note"), follows: undefined }];
  followPhoto(edited, "f1", stripped, a);
  expect((edited[0] as TextLayer).text).toBe("My custom note");
});

test("each drawing is offered once", () => {
  const all = DRAWINGS.flatMap(({ marks }) => marks);

  expect(all).toHaveLength(new Set(all).size);
});

test("a turned layer is found where it is seen", () => {
  const long = mark({ x: 0, y: 200, w: 400, h: 100, rot: 90 });

  expect(layerAt([long], 200, 80)?.id).toBe("mark");
  expect(layerAt([long], 20, 250)).toBeUndefined();
});

test("another shape keeps full photos full and drawings in shape", () => {
  const full = { ...mark({ id: "photo", w: 2160, h: 1350 }), type: "photo", frame: "none" };
  const doc = {
    format: "portrait",
    layers: [full as unknown as PhotoLayer, mark({ y: 1250 })],
  } as unknown as Doc;
  changeFormat(doc, "story");

  expect(doc.layers[0]).toMatchObject({ y: 0, h: FORMATS.story.height });
  expect(doc.layers[1]).toMatchObject({ w: 100, h: 100 });
  expect(doc.format).toBe("story");
});

test("another shape keeps blocks behind their words, and strips in one piece", () => {
  const strip = { rot: 4, x: 100, w: 200 };
  const turned = {
    ...mark({ ...strip, id: "photo", y: 700, h: 200 }),
    type: "photo",
    frame: "none",
  };
  const doc = {
    format: "portrait",
    layers: [
      mark({ mark: "block", w: 1080, h: 1350 }),
      mark({ ...strip, mark: "block", y: 175, h: 1000 }),
      turned as unknown as PhotoLayer,
    ],
  } as unknown as Doc;

  for (const format of ["story", "square"] as const) {
    changeFormat(doc, format);
    const [full, block, inside] = doc.layers;
    const { height } = FORMATS[format];

    expect(full).toMatchObject({ y: 0, h: height });
    expect(block!.y + 500).toBeCloseTo(height / 2);
    expect(inside!.y - block!.y).toBeCloseTo(525);
  }
});

test("a grid is posted from its last tile to its first, a carousel from its first slide", () => {
  expect(partsOf({ slides: 2 })).toEqual([
    { slide: 0, row: 0 },
    { slide: 1, row: 0 },
  ]);
  expect(partsOf({ slides: 3, rows: 1 }).map(({ slide }) => slide)).toEqual([2, 1, 0]);
  expect(partsOf({ slides: 3, rows: 2 }).map(({ slide, row }) => [slide, row])).toEqual([
    [2, 1],
    [1, 1],
    [0, 1],
    [2, 0],
    [1, 0],
    [0, 0],
  ]);
});

test("files have safe names in the order of the slides", () => {
  const slides = Array.from({ length: 11 }, () => new Blob([], { type: "image/jpeg" }));
  const names = nameFiles("Été à Paris / 2026?", slides).map(({ name }) => name);

  expect(names[0]).toBe("ete-a-paris-2026-01.jpg");
  expect(names).toEqual(names.toSorted());
  expect(nameFiles("東京", slides)[0]!.name).toBe("carousel-01.jpg");
});

test("mergeCells expands cleanly over straddling spans and splitCell restores reading order", () => {
  const start = gridCells(3, 3);
  const first = mergeCells(start, 0, 1);
  expect(first.merged).toEqual([0, 0, 2, 1]);
  expect(first.cells).toHaveLength(8);

  // Merging [0,0,2,1] with [1,1,1,1] must absorb [0,1,1,1] too so cells stay rectangular.
  const second = mergeCells(first.cells, 0, 3);
  expect(second.merged).toEqual([0, 0, 2, 2]);
  expect(second.cells).toHaveLength(6);

  const restored = splitCell(second.cells, second.focus);
  expect(restored.cells).toEqual(start);
  expect(restored.focus).toBe(0);
});
