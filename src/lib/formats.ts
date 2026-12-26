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

export const heightOf = (doc: Pick<Doc, "format">): number => FORMATS[doc.format].height;

/** Moves an edited carousel to another shape. Frames stretch and show more or less of their photo. */
export function changeFormat(doc: Doc, format: FormatId): void {
  const scale = FORMATS[format].height / heightOf(doc);

  for (const layer of doc.layers) {
    if (layer.type === "text") {
      layer.y *= scale;
      continue;
    }

    // Upright frames can take another shape. Turned ones and drawings would look bent.
    if (layer.type === "photo" && layer.rot === 0 && layer.frame !== "instant") {
      layer.y *= scale;
      layer.h *= scale;
    } else {
      layer.y = (layer.y + layer.h / 2) * scale - layer.h / 2;
    }
  }

  doc.format = format;
}
