import { layoutText } from "./text";
import type { Layer } from "./types";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** The box of a layer before it is turned. The height of a text depends on its words. */
export function boxOf(layer: Layer): Rect {
  if (layer.type !== "text") {
    return { x: layer.x, y: layer.y, w: layer.w, h: layer.h };
  }

  const { height } = layoutText(layer);

  return {
    x: layer.x,
    y: layer.anchor === "bottom" ? layer.y - height : layer.y,
    w: layer.w,
    h: height,
  };
}

/** From a point on the carousel to a point inside of the box of a layer. */
function toLocal(layer: Layer, px: number, py: number): { x: number; y: number } {
  const { x, y, w, h } = boxOf(layer);
  const angle = (-layer.rot * Math.PI) / 180;
  const dx = px - x - w / 2;
  const dy = py - y - h / 2;

  return {
    x: dx * Math.cos(angle) - dy * Math.sin(angle) + w / 2,
    y: dx * Math.sin(angle) + dy * Math.cos(angle) + h / 2,
  };
}

/** The upright box around a turned layer. */
export function boundsOf(layer: Layer): Rect {
  const { x, y, w, h } = boxOf(layer);
  const angle = (layer.rot * Math.PI) / 180;
  const width = Math.abs(w * Math.cos(angle)) + Math.abs(h * Math.sin(angle));
  const height = Math.abs(w * Math.sin(angle)) + Math.abs(h * Math.cos(angle));

  return { x: x + (w - width) / 2, y: y + (h - height) / 2, w: width, h: height };
}

/** The layer on top at a point, or nothing. */
export function layerAt(layers: Layer[], px: number, py: number): Layer | undefined {
  return layers.findLast((layer) => {
    const { w, h } = boxOf(layer);
    const { x, y } = toLocal(layer, px, py);
    // Thin lines and small words would be hard to hit with a finger.
    const extra = Math.max(0, 40 - Math.min(w, h)) / 2;
    // Long film strips and strings lie under everything. They would catch each touch.
    const reach = layer.type === "mark" && w > 2000 ? -h * 0.3 : extra;

    return x >= -reach && x <= w + reach && y >= -reach && y <= h + reach;
  });
}
