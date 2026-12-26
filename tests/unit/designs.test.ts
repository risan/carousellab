import { describe, expect, test } from "vitest";
import { DESIGNS, plan, whenOf } from "../../src/lib/designs";
import { FORMATS, MAX_SLIDES, WIDTH } from "../../src/lib/formats";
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

test("the date of the photos is short", () => {
  expect(whenOf([{ date: "2026-05-03" }, { date: "2026-05-20" }])).toBe("May 2026");
  expect(whenOf([{ date: "2025-12-30" }, { date: "2026-01-02" }])).toBe("2025 – 2026");
  expect(whenOf([{}])).toBe("a few good days");
});
