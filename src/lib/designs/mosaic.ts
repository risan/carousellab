import { cropLoss } from "../focus";
import type { Rect } from "../geometry";

interface Piece {
  /** Width divided by height, when no photo is cropped. */
  shape: number;
  place: (box: Rect) => Rect[];
}

/** Cuts a box in two again and again, until each photo has its own part. */
function cut(shapes: number[], gap: number, next: () => number): Piece {
  if (shapes.length === 1) {
    return { shape: shapes[0]!, place: (box) => [box] };
  }

  // Mostly near the middle, so that no photo gets much smaller than the others.
  const at = 1 + Math.floor(((next() + next()) / 2) * (shapes.length - 1));
  const a = cut(shapes.slice(0, at), gap, next);
  const b = cut(shapes.slice(at), gap, next);

  if (next() < 0.5) {
    const shape = a.shape + b.shape;

    return {
      shape,
      place: ({ x, y, w, h }) => {
        const first = ((w - gap) * a.shape) / shape;

        return [
          ...a.place({ x, y, w: first, h }),
          ...b.place({ x: x + first + gap, y, w: w - gap - first, h }),
        ];
      },
    };
  }

  const shape = 1 / (1 / a.shape + 1 / b.shape);

  return {
    shape,
    place: ({ x, y, w, h }) => {
      const first = ((h - gap) * shape) / a.shape;

      return [
        ...a.place({ x, y, w, h: first }),
        ...b.place({ x, y: y + first + gap, w, h: h - gap - first }),
      ];
    },
  };
}

/** Fills a box with photos of these shapes: tries many ways to cut it, and takes the one that crops the least. */
export function mosaic(shapes: number[], box: Rect, gap: number, next: () => number): Rect[] {
  // Very long photos would leave only thin stripes for the others.
  const calm = shapes.map((shape) => Math.min(1.8, Math.max(0.6, shape)));
  let best: Rect[] = [];
  let bestCost = Infinity;

  for (let i = 0; i < 500 && shapes.length > 0; i++) {
    const rects = cut(calm, gap, next).place(box);
    const sides = rects.map(({ w, h }) => Math.min(w, h));

    // Many gaps next to each other can need more space than there is.
    if (Math.min(...sides) <= 0) {
      continue;
    }

    const loss = rects.reduce(
      (sum, { w, h }, slot) => sum + cropLoss({ w: calm[slot]!, h: 1 }, w / h),
      0,
    );
    const cost =
      (loss / rects.length) * 4 + 1.4 * Math.log(Math.max(...sides) / Math.min(...sides));

    if (cost < bestCost) {
      best = rects;
      bestCost = cost;
    }
  }

  return best;
}
