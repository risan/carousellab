import { describe, expect, test } from "vitest";
import { DESIGNS, GRIDS, followPhoto, plan, planGrid, whenOf } from "../../src/lib/designs";
import { COLUMNS, FORMATS, MAX_SLIDES, TILE, WIDTH } from "../../src/lib/formats";
import { FAVORITES } from "../../src/lib/films";
import { FONTS } from "../../src/lib/fonts";
import type { FormatId } from "../../src/lib/types";
import { photo } from "./photo";

const SHAPES = [
  [3000, 2000],
  [2000, 3000],
  [2000, 2000],
  [4000, 1500],
] as const;
const some = (count: number) =>
  Array.from({ length: count }, (_, i) => photo(`photo-${i}`, SHAPES[(i * 3) % 4]!));

describe.each(DESIGNS)("$name", (design) => {
  test.each(Array.from({ length: 40 }, (_, i) => i + 1))(
    "gives each of %i photos one place",
    (count) => {
      const photos = some(count);

      for (const format of Object.keys(FORMATS) as FormatId[]) {
        for (const seed of [1, 2, 3]) {
          const words = { title: "Lisbon", when: "May 2026" };
          const { slides, layers, used } = plan({ design, photos, words, format, seed });
          const shown = layers.flatMap((layer) => (layer.type === "photo" ? [layer] : []));

          expect(used).toBe(count);
          expect(shown.map((layer) => layer.photo).toSorted()).toEqual(
            photos.map(({ id }) => id).toSorted(),
          );
          expect(slides).toBeLessThanOrEqual(MAX_SLIDES);

          for (const { x, y, w, h } of shown) {
            expect(x + w / 2).toBeGreaterThan(0);
            expect(x + w / 2).toBeLessThan(slides * WIDTH);
            expect(y + h / 2).toBeGreaterThan(0);
            expect(y + h / 2).toBeLessThan(FORMATS[format].height);
          }

          // No slide without a photo or words.
          for (let slide = 0; slide < slides; slide++) {
            const here = layers.some(
              ({ type, x, w }) =>
                type !== "mark" && x < (slide + 1) * WIDTH - 40 && x + w > slide * WIDTH + 40,
            );
            expect(here, `slide ${slide + 1} of ${slides} (${format}, ${seed})`).toBe(true);
          }

          for (const layer of layers) {
            expect(layer.type !== "text" || layer.role !== "title" || layer.text === "Lisbon").toBe(
              true,
            );
            expect(Number.isFinite(layer.x + layer.y + layer.w + layer.rot)).toBe(true);
            expect(layer.type !== "text" || layer.font in FONTS).toBe(true);
          }
        }
      }
    },
  );

  test("uses a film that the list has", () => {
    expect(["", ...FAVORITES.map(({ id }) => id)]).toContain(design.film);
  });
});

describe.each(GRIDS)("grid: $name", (design) => {
  test.each([1, 2, 3])("%i rows are filled by any number of photos", (rows) => {
    for (let count = 0; count <= 40; count++) {
      const photos = some(count);
      const words = { title: "Lisbon", when: "May 2026" };
      const { slides, layers, used } = planGrid({ design, photos, words, rows, seed: count });
      const shown = layers.flatMap((layer) => (layer.type === "photo" ? [layer] : []));

      expect(slides).toBe(COLUMNS);
      expect(shown).toHaveLength(used);
      expect(new Set(shown.map((layer) => layer.photo)).size).toBe(used);
      expect(used).toBeGreaterThan(count ? 0 : -1);

      for (const layer of shown) {
        expect(Math.min(layer.w, layer.h)).toBeGreaterThan(100);
        expect(Math.min(layer.x, layer.y)).toBeGreaterThanOrEqual(0);
        expect(layer.x + layer.w).toBeLessThanOrEqual(COLUMNS * WIDTH + 0.01);
        expect(layer.y + layer.h).toBeLessThanOrEqual(rows * TILE + 0.01);
      }
    }
  });

  test.each([1, 2, 3])("%i rows: long words do not run into each other", (rows) => {
    const words = { title: "Holiday in Amsterdam", when: "January – December 2026" };
    const { layers } = planGrid({ design, photos: some(5), words, rows, seed: 1 });
    // The most space that each text can take.
    const boxes = layers.flatMap((layer) => {
      if (layer.type !== "text") {
        return [];
      }

      expect(layer.lines).toBeGreaterThan(0);
      const h = layer.lines * layer.size * layer.leading;

      return [{ ...layer, y: layer.anchor === "bottom" ? layer.y - h : layer.y, h }];
    });

    for (const [i, a] of boxes.entries()) {
      expect(a.y + a.h).toBeLessThanOrEqual(rows * TILE);

      for (const b of boxes.slice(i + 1)) {
        const isApart =
          a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
        expect(isApart, `${a.text} and ${b.text}`).toBe(true);
      }
    }
  });
});

test("a collage has a place for each of 24 photos", () => {
  const [design, words] = [GRIDS.find(({ id }) => id === "grid-collage")!, { title: "", when: "" }];

  for (const count of [2, 9, 24]) {
    expect(planGrid({ design, photos: some(count), words, rows: 3, seed: 1 }).used).toBe(count);
  }
});

test("too many photos fill 20 slides and leave the rest out", () => {
  for (const design of DESIGNS) {
    const words = { title: "", when: "" };
    const input = { design, photos: some(150), words, format: "portrait", seed: 1 } as const;
    const { slides, used } = plan(input);

    expect(slides).toBeLessThanOrEqual(MAX_SLIDES);
    expect(used).toBeGreaterThan(18);
    expect(used).toBeLessThan(150);
  }
});

test("new photos go behind the slides that are there", () => {
  const words = { title: "", when: "" };
  const after = { slides: 4, photos: 5 };
  const input = { design: DESIGNS[0]!, photos: some(3), words, format: "square", seed: 1 } as const;
  const { slides, layers } = plan({ ...input, after });

  expect(slides).toBeGreaterThan(4);
  expect(layers.every((layer) => layer.type !== "photo" || layer.x + layer.w / 2 > 4 * WIDTH)).toBe(
    true,
  );
});

test("few slides are left, and all photos still get a place", () => {
  const words = { title: "", when: "" };
  const photos = [
    [800, 1000],
    [1600, 900],
    [900, 1200],
    [900, 1200],
  ].map(([w, h], i) => photo(`photo-${i}`, [w!, h!]));

  for (const design of DESIGNS.filter(({ spreads }) => spreads.some((s) => s.slides === 1))) {
    for (let seed = 1; seed <= 40; seed++) {
      const after = { slides: 16, photos: 16 };
      expect(plan({ design, photos, words, format: "portrait", seed, after }).used).toBe(4);
    }
  }
});

test("dates and colours follow the photo in their frame, unless people changed them", () => {
  const dated = (id: string, date: string, light: number) => ({
    ...photo(id, [2000, 2000]),
    date,
    light: Array.from({ length: 64 }, () => light),
  });
  const [june, may] = [dated("a", "2026-06-14", 0.2), dated("b", "2026-05-03", 0.9)];
  let dates = 0;
  let colors = 0;

  for (const design of DESIGNS) {
    const words = { title: "Lisbon", when: "2026" };
    const photos = Array.from({ length: 9 }, (_, i) => ({ ...june, id: `photo-${i}` }));
    const { layers } = plan({ design, photos, words, format: "portrait", seed: 1 });

    for (const layer of layers) {
      if (layer.type !== "text" || !layer.follows) {
        continue;
      }

      const { frame, remark, part } = layer.follows;
      expect(layers.some(({ id, type }) => id === frame && type === "photo")).toBe(true);

      if (remark !== undefined) {
        dates++;
        expect(layer.text).toBe("June 14");
        followPhoto(layers, frame, june, may);
        expect(layer.text).toBe("May 3");
        layer.text = "By hand";
        followPhoto(layers, frame, may, june);
        expect(layer.text).toBe("By hand");
      }

      if (part) {
        colors++;
        layer.color = "#ffffff";
        followPhoto(layers, frame, june, may);
        expect(layer.color).toBe("#141414");
      }
    }
  }

  expect(dates).toBeGreaterThan(5);
  expect(colors).toBeGreaterThan(0);
});

test("the date of the photos is short", () => {
  expect(whenOf([{ date: "2026-05-03" }, { date: "2026-05-20" }])).toBe("May 2026");
  expect(whenOf([{ date: "2025-12-30" }, { date: "2026-01-02" }])).toBe("2025 – 2026");
  expect(whenOf([{}])).toBe("Undated");
});

test("only Midnight and Numbers have a black and white film", () => {
  const isGrey = ({ film }: { film: string }) =>
    ["kodak_tri_x_400", "ilford_hp5_plus"].includes(film);

  expect([...DESIGNS, ...GRIDS].filter(isGrey).map(({ id }) => id)).toEqual([
    "midnight",
    "numbers",
  ]);
});

test("Contact roll places all film strips behind photos and fills every exported row", () => {
  const design = GRIDS.find(({ id }) => id === "grid-contact")!;
  const words = { title: "Roll 01", when: "May 2026" };

  for (const count of [1, 2, 4, 9]) {
    const { layers } = planGrid({ design, photos: some(count), words, rows: 3, seed: 1 });
    const strips = layers.filter((layer) => layer.type === "mark" && layer.mark === "filmstrip");
    const firstPhoto = layers.findIndex((layer) => layer.type === "photo");
    const lastStrip = layers.findLastIndex(
      (layer) => layer.type === "mark" && layer.mark === "filmstrip",
    );

    expect(strips).toHaveLength(3);
    expect(lastStrip).toBeLessThan(firstPhoto);
  }
});

test("new profile grids leave zero blank exported posts for small photo sets", () => {
  const newIds = [
    "grid-editorial",
    "grid-arches",
    "grid-contact",
    "grid-stamps",
    "grid-panorama",
    "grid-swiss",
  ];
  const words = { title: "Lisbon", when: "May 2026" };

  for (const id of newIds) {
    const design = GRIDS.find((grid) => grid.id === id)!;

    for (const rows of [1, 2, 3]) {
      for (const count of [1, 2, 3, 5, 7, 9]) {
        const { layers } = planGrid({ design, photos: some(count), words, rows, seed: 1 });

        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < COLUMNS; col++) {
            const tx = col * WIDTH;
            const ty = row * TILE;
            const covered = layers.some((layer) => {
              const h =
                layer.type === "text"
                  ? layer.size * layer.leading * Math.max(1, layer.lines)
                  : layer.h;
              const top =
                layer.type === "text" && layer.anchor === "bottom" ? layer.y - h : layer.y;

              return (
                layer.x < tx + WIDTH - 20 &&
                layer.x + layer.w > tx + 20 &&
                top < ty + TILE - 20 &&
                top + h > ty + 20
              );
            });
            expect(covered, `${id} rows=${rows} count=${count} tile=(${col},${row})`).toBe(true);
          }
        }
      }
    }
  }
});

test("two-line cover titles stay clear of photos on Zine, Runway and Chronicle in all formats", () => {
  const words = { title: "ABC\nDEF", when: "May 2026" };

  for (const id of ["zine", "runway", "chronicle"]) {
    const design = DESIGNS.find((item) => item.id === id)!;

    for (const format of Object.keys(FORMATS) as FormatId[]) {
      for (const seed of [1, 2]) {
        const { layers } = plan({ design, photos: some(1), words, format, seed });
        const title = layers.find((layer) => layer.type === "text" && layer.role === "title");
        const firstPhoto = layers.find((layer) => layer.type === "photo");
        expect(title && firstPhoto).toBeTruthy();

        if (title?.type === "text" && firstPhoto?.type === "photo") {
          const lineCount = Math.min(2, Math.max(1, title.lines || 2));
          const h = title.size * title.leading * lineCount;
          const top = title.anchor === "bottom" ? title.y - h : title.y;
          const bottom = top + h;
          const apart = bottom <= firstPhoto.y + 2 || top >= firstPhoto.y + firstPhoto.h - 2;
          expect(
            apart,
            `${id} ${format} seed=${seed}: title [${top},${bottom}] vs photo [${firstPhoto.y},${firstPhoto.y + firstPhoto.h}]`,
          ).toBe(true);
        }
      }
    }
  }
});

test("Cinema timecodes stay two-digit past ten slides", () => {
  const design = DESIGNS.find(({ id }) => id === "cinema")!;
  const { layers } = plan({
    design,
    photos: some(20),
    words: { title: "After hours", when: "May 2026" },
    format: "portrait",
    seed: 1,
  });
  const codes = layers
    .filter((layer) => layer.type === "text" && layer.text.startsWith("00:"))
    .map((layer) => (layer.type === "text" ? layer.text : ""));
  expect(codes.length).toBeGreaterThan(0);

  for (const code of codes) {
    expect(code).toMatch(/^00:\d{2}:\d{2}$/);
  }
});

test("Postage sheet postmark stays clear of long date ranges and titles", () => {
  const design = GRIDS.find(({ id }) => id === "grid-stamps")!;
  const words = { title: "Holiday in Amsterdam", when: "January – December 2026" };
  const { layers } = planGrid({ design, photos: some(6), words, rows: 3, seed: 1 });
  const postmark = layers.find((layer) => layer.type === "mark" && layer.mark === "postmark")!;
  expect(postmark).toBeDefined();

  for (const layer of layers) {
    if (layer.type !== "text") {
      continue;
    }

    const apart = layer.x + layer.w <= postmark.x || postmark.x + postmark.w <= layer.x;
    expect(apart, layer.text).toBe(true);
  }
});
