import { COLUMNS, FORMATS, MAX_SLIDES, TILE } from "../formats";
import { random } from "../random";
import type { FormatId, Layer, PhotoMeta } from "../types";
import { Kit, type Design, type GridDesign, type Spread, type Words } from "./kit";

interface Plan {
  slides: number;
  layers: Layer[];
  /** How many photos found a place. */
  used: number;
}

interface PlanInput {
  design: Design;
  photos: PhotoMeta[];
  words: Omit<Words, "remarks">;
  format: FormatId;
  seed: number;
  /** Goes on after these slides, without a cover. */
  after?: { slides: number; photos: number };
}

interface GridInput extends Pick<PlanInput, "photos" | "words" | "seed"> {
  design: GridDesign;
  rows: number;
}

/** Arranges the photos on one picture that covers rows of the profile grid. */
export function planGrid({ design, photos, words, rows, seed }: GridInput): Plan {
  const kit = new Kit(
    rows * TILE,
    { ...words, remarks: design.remarks },
    { slides: 0, photos: 0 },
    random(seed * 97 + 13),
  );
  design.draw(
    kit,
    photos.map(({ w, h }) => w / h),
  );
  const { order } = kit.match(photos);

  return { slides: COLUMNS, layers: kit.layers(order), used: order.length };
}

/** For 0, 1, 2 … slides: how many photos can fill them exactly, or leave some of the slides out. */
function fillings(spreads: Spread[]): Set<number>[] {
  const all = [new Set([0])];

  for (let slides = 1; slides <= MAX_SLIDES; slides++) {
    const counts = new Set(all[slides - 1]);

    for (const spread of spreads) {
      for (const count of all[slides - spread.slides] ?? []) {
        counts.add(count + spread.photos);
      }
    }

    all.push(counts);
  }

  return all;
}

/**
 * Fills a design with photos. For each step it tries every spread that still fits and takes the one that cuts off the
 * least of the next photos, without showing the same layout twice in a row.
 */
export function plan({ design, photos, words, format, seed, after }: PlanInput): Plan {
  const next = random(seed * 97 + 13);
  const height = FORMATS[format].height;
  const start = after ?? { slides: 0, photos: 0 };
  const layers: Layer[] = [];
  const recent: Spread[] = [];
  const counts = fillings(design.spreads);
  let slides = start.slides;
  let used = 0;

  const step = (spreads: Spread[]): boolean => {
    const left = photos.slice(used);
    const room = MAX_SLIDES - slides;
    const usable = spreads.filter(
      (spread) => spread.photos <= left.length && spread.slides <= room,
    );
    /** How many of the photos find a place when this spread is next. */
    const placed = (spread: Spread) => {
      const others = left.length - spread.photos;

      return (
        spread.photos +
        Math.max(...[...counts[room - spread.slides]!].filter((count) => count <= others))
      );
    };
    // Airy spreads are only good while the rest of the photos still finds a place.
    const target = Math.max(0, ...usable.map(placed));
    let best: { spread: Spread; kit: Kit; order: PhotoMeta[]; cost: number } | undefined;

    for (const spread of usable) {
      if (placed(spread) < target) {
        continue;
      }

      const kit = new Kit(
        height,
        { ...words, remarks: design.remarks },
        { slides, photos: start.photos + used },
        next,
      );
      spread.draw(kit);
      const { order, loss } = kit.match(left);
      const age = recent.lastIndexOf(spread);
      const repeated = age < 0 ? 0 : 1.2 / (recent.length - age);
      // Spreads the photos evenly, so the last slides are not much fuller than the first ones.
      const crowded = left.length / room - spread.photos / spread.slides;
      const cost = loss * 2 + repeated + Math.max(0, crowded) * 3 + next() * 0.45;

      if (!best || cost < best.cost) {
        best = { spread, kit, order, cost };
      }
    }

    if (!best) {
      return false;
    }

    layers.push(...best.kit.layers(best.order));
    slides += best.spread.slides;
    used += best.spread.photos;
    recent.push(best.spread);

    return true;
  };

  if (!after) {
    step(design.covers);
  }

  while (used < photos.length && step(design.spreads)) {
    // Each step places the next photos.
  }

  return { slides: Math.max(1, slides), layers, used };
}
