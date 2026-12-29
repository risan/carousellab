import { describe, expect, test } from "vitest";
import { contrast, mainColors, palettesFrom } from "../../src/lib/color";
import { nameFiles } from "../../src/lib/export";
import { focusOf, sourceRect } from "../../src/lib/focus";
import { FORMATS, changeFormat, partsOf } from "../../src/lib/formats";
import { layerAt } from "../../src/lib/geometry";
import { GRID_LAYOUTS, LAYOUTS, customLayout, placesOf } from "../../src/lib/layouts";
import { DRAWINGS } from "../../src/lib/marks";
import { PALETTES } from "../../src/lib/palettes";
import { formatExif } from "../../src/lib/photos";
import type { Doc, MarkLayer, PhotoLayer } from "../../src/lib/types";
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

test("camera EXIF formats available fields with separators", () => {
  expect(
    formatExif({
      camera: "FUJIFILM X100V",
      focal: "23mm",
      aperture: "f/2",
      shutter: "1/500s",
      iso: 400,
    }),
  ).toBe("FUJIFILM X100V · 23mm · f/2 · 1/500s · ISO 400");
  expect(formatExif({ focal: "50mm", aperture: "f/1.8" })).toBe("50mm · f/1.8");
  expect(formatExif(undefined)).toBe("");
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
