import { layerAt } from "./geometry";
import type { Doc, FormatId } from "./types";

/** Width of a slide in the units of a design. */
export const WIDTH = 1080;
/** The most that Instagram takes in one post. */
export const MAX_SLIDES = 20;

export const FORMATS: Record<FormatId, { name: string; ratio: string; height: number }> = {
  portrait: { name: "Portrait", ratio: "4:5", height: 1350 },
  tall: { name: "Tall", ratio: "3:4", height: 1440 },
  square: { name: "Square", ratio: "1:1", height: 1080 },
  story: { name: "Story", ratio: "9:16", height: 1920 },
};

/** The profile of Instagram has three posts next to each other. */
export const COLUMNS = 3;
/** The profile shows posts in the shape 3:4. */
export const TILE = FORMATS.tall.height;

type Shape = Pick<Doc, "format" | "rows">;

/** The height of the whole drawing. */
export const heightOf = ({ format, rows }: Shape): number =>
  rows ? rows * TILE : FORMATS[format].height;

/** The height of each picture that is saved. */
export const postHeightOf = ({ format, rows }: Shape): number =>
  rows ? TILE : FORMATS[format].height;

/** One picture to save: a slide of a carousel, or a tile of a grid. */
export interface Part {
  slide: number;
  row: number;
}

/** The pictures to save, in the order in which people post them. */
export function partsOf({ slides, rows }: Pick<Doc, "slides" | "rows">): Part[] {
  const parts = Array.from({ length: slides * (rows ?? 1) }, (_, i) => ({
    slide: i % slides,
    row: Math.floor(i / slides),
  }));

  // A profile puts the newest post first, so a grid begins with its last tile.
  return rows ? parts.toReversed() : parts;
}

/** Moves an edited carousel to another shape. Frames stretch and show more or less of their photo. */
export function changeFormat(doc: Doc, format: FormatId): void {
  const scale = FORMATS[format].height / heightOf(doc);
  // Turned photos on a turned block are a strip. They move with their block, so they stay on it.
  const strips = doc.layers.flatMap((layer) =>
    layer.type === "mark" && layer.mark === "block" && layer.rot !== 0 ? [{ ...layer }] : [],
  );

  for (const layer of doc.layers) {
    if (layer.type === "text") {
      layer.y *= scale;
      continue;
    }

    // Upright frames and blocks can take another shape. Turned ones and drawings would look bent.
    const canStretch = layer.type === "photo" ? layer.frame !== "instant" : layer.mark === "block";

    if (canStretch && layer.rot === 0) {
      layer.y *= scale;
      layer.h *= scale;
      continue;
    }

    const [x, y] = [layer.x + layer.w / 2, layer.y + layer.h / 2];
    const strip = strips.find((block) => block.rot === layer.rot && layerAt([block], x, y));
    layer.y += (strip ? strip.y + strip.h / 2 : y) * (scale - 1);
  }

  doc.format = format;
}
