import type { PhotoMeta } from "./types";

type Look = Pick<PhotoMeta, "w" | "h" | "columns" | "rows">;

/** Where to put a window of this share, so that it holds as much of what there is to see as possible. */
function bestStart(weights: number[], share: number): number {
  if (share >= 0.999) {
    return 0.5;
  }

  const total = weights.reduce((sum, weight) => sum + weight, 0) || 1;
  const size = weights.length * share;
  const free = weights.length - size;
  let best = 0.5;
  let bestScore = -Infinity;

  for (let step = 0; step <= 20; step++) {
    const place = step / 20;
    const start = place * free;
    let inside = 0;

    for (const [i, weight] of weights.entries()) {
      inside += weight * Math.max(0, Math.min(i + 1, start + size) - Math.max(i, start));
    }

    // People put the subject near the middle, so leaving it needs a reason.
    const score = inside / total - 0.12 * Math.abs(place - 0.5);

    if (score > bestScore) {
      best = place;
      bestScore = score;
    }
  }

  return best;
}

/** The part of a photo to show in a frame of this shape (width divided by height). */
export function focusOf(photo: Look, shape: number): { fx: number; fy: number } {
  const own = photo.w / photo.h;

  return own > shape
    ? { fx: bestStart(photo.columns, shape / own), fy: 0.5 }
    : { fx: 0.5, fy: bestStart(photo.rows, own / shape) };
}

/** How much of a photo is cut off in a frame of this shape, from 0 to 1. */
export const cropLoss = (photo: Pick<PhotoMeta, "w" | "h">, shape: number): number => {
  const own = photo.w / photo.h;

  return 1 - Math.min(own / shape, shape / own);
};

/** The part of the picture to draw, in its own pixels. */
export function sourceRect(
  picture: { width: number; height: number },
  shape: number,
  { fx, fy, zoom }: { fx: number; fy: number; zoom: number },
): { x: number; y: number; w: number; h: number } {
  const own = picture.width / picture.height;
  const w = (own > shape ? picture.height * shape : picture.width) / zoom;
  const h = (own > shape ? picture.height : picture.width / shape) / zoom;

  return { x: (picture.width - w) * fx, y: (picture.height - h) * fy, w, h };
}
