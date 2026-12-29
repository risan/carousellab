import type { Rect } from "./geometry";
import type { PhotoLayer, PhotoMeta } from "./types";

type Look = Pick<PhotoMeta, "w" | "h" | "columns" | "rows">;
type Size = { width: number; height: number };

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
  picture: Size,
  shape: number,
  { fx, fy, zoom }: { fx: number; fy: number; zoom: number },
): Rect {
  const own = picture.width / picture.height;
  const w = (own > shape ? picture.height * shape : picture.width) / zoom;
  const h = (own > shape ? picture.height : picture.width / shape) / zoom;

  return { x: (picture.width - w) * fx, y: (picture.height - h) * fy, w, h };
}

/** Shared placement for drawing, panning and export sizing in both Fill (cover) and Fit (contain) modes. */
export function photoPlacement(
  picture: Size,
  inner: Rect,
  layer: Pick<PhotoLayer, "fx" | "fy" | "zoom" | "fit">,
): { source: Rect; dest: Rect; scale: number } {
  if (layer.fit === "contain") {
    const scale = Math.min(inner.w / picture.width, inner.h / picture.height) * layer.zoom;
    const w = picture.width * scale;
    const h = picture.height * scale;

    return {
      source: { x: 0, y: 0, w: picture.width, h: picture.height },
      dest: {
        x: inner.x + (inner.w - w) * layer.fx,
        y: inner.y + (inner.h - h) * layer.fy,
        w,
        h,
      },
      scale,
    };
  }

  const scale = Math.max(inner.w / picture.width, inner.h / picture.height) * layer.zoom;

  return {
    source: sourceRect(picture, inner.w / inner.h, layer),
    dest: inner,
    scale,
  };
}

/** Updates fx/fy for a pointer drag (dx, dy in board coordinates) matching the rendered photo placement and flips. */
export function panPhoto(
  layer: Pick<PhotoLayer, "fx" | "fy" | "zoom" | "rot" | "fit" | "flipX" | "flipY">,
  picture: Size,
  inner: Rect,
  dx: number,
  dy: number,
): { fx: number; fy: number } {
  const angle = (-layer.rot * Math.PI) / 180;
  const by = {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
  const limit = (value: number) => Math.min(1, Math.max(0, value));
  let { fx, fy } = layer;

  if (layer.fit === "contain") {
    const { dest } = photoPlacement(picture, inner, layer);
    const spanX = inner.w - dest.w;
    const spanY = inner.h - dest.h;

    if (Math.abs(spanX) > 1) {
      fx = limit(fx + by.x / spanX);
    }

    if (Math.abs(spanY) > 1) {
      fy = limit(fy + by.y / spanY);
    }

    return { fx, fy };
  }

  const { scale } = photoPlacement(picture, inner, layer);
  const freeX = picture.width * scale - inner.w;
  const freeY = picture.height * scale - inner.h;
  const signX = layer.flipX ? 1 : -1;
  const signY = layer.flipY ? 1 : -1;

  if (freeX > 1) {
    fx = limit(fx + (signX * by.x) / freeX);
  }

  if (freeY > 1) {
    fy = limit(fy + (signY * by.y) / freeY);
  }

  return { fx, fy };
}
