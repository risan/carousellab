import { cssFont } from "./fonts";
import type { TextLayer } from "./types";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface TextLayout {
  lines: string[];
  size: number;
  lineHeight: number;
  height: number;
}

let measurer: Context | undefined;

function ruler(): Context {
  measurer ??= document.createElement("canvas").getContext("2d")!;

  return measurer;
}

const shownText = (layer: TextLayer) => (layer.caps ? layer.text.toUpperCase() : layer.text);

function widthOf(context: Context, text: string, tracking: number): number {
  return context.measureText(text).width + tracking * [...text].length;
}

/** The longest start of a word that fits, but at least one letter. */
function piece(word: string, width: number, measure: (text: string) => number): string {
  const letters = [...word];
  let count = 1;

  while (count < letters.length && measure(letters.slice(0, count + 1).join("")) <= width) {
    count++;
  }

  return letters.slice(0, count).join("");
}

/** Words that are longer than a line break inside. Otherwise they would run out of their box and over a fold. */
function wrap(
  text: string,
  width: number,
  measure: (text: string) => number,
): { lines: string[]; fits: boolean } {
  const lines: string[] = [];
  let fits = true;

  for (const paragraph of text.split("\n")) {
    let line = "";

    for (let word of paragraph.split(" ")) {
      const longer = line ? `${line} ${word}` : word;

      if (measure(longer) <= width) {
        line = longer;
        continue;
      }

      if (line) {
        lines.push(line);
      }

      while (measure(word) > width && [...word].length > 1) {
        const start = piece(word, width, measure);
        lines.push(start);
        word = word.slice(start.length);
        fits = false;
      }

      line = word;
    }

    lines.push(line);
  }

  return { lines, fits };
}

const layouts = new Map<string, TextLayout>();

/** Measured text is wrong until its font has arrived. */
export const forgetLayouts = (): void => layouts.clear();

export function layoutText(layer: TextLayer): TextLayout {
  const text = shownText(layer);
  const key = [
    text,
    layer.font,
    layer.size,
    layer.w,
    layer.leading,
    layer.tracking,
    layer.lines,
  ].join("|");
  const known = layouts.get(key);

  if (known) {
    return known;
  }

  const context = ruler();
  let size = layer.size;
  let lines: string[];

  for (;;) {
    context.font = cssFont(layer.font, size);
    const tracking = layer.tracking * size;
    const result = wrap(text, layer.w, (part) => widthOf(context, part, tracking));
    lines = result.lines;

    if (!layer.lines || size <= 16 || (result.fits && lines.length <= layer.lines)) {
      break;
    }

    size *= 0.95;
  }

  const lineHeight = size * layer.leading;
  const layout = { lines, size, lineHeight, height: lineHeight * lines.length };

  if (layouts.size > 500) {
    layouts.clear();
  }

  layouts.set(key, layout);

  return layout;
}

/** Draws into a box that starts at 0, 0. */
export function drawText(context: Context, layer: TextLayer, color: string): void {
  const { lines, size, lineHeight } = layoutText(layer);
  const tracking = layer.tracking * size;
  context.font = cssFont(layer.font, size);
  context.fillStyle = color;
  context.textBaseline = "alphabetic";
  context.textAlign = "left";
  const canSpace: boolean = "letterSpacing" in context;

  if (canSpace) {
    context.letterSpacing = `${tracking}px`;
  }

  for (const [i, line] of lines.entries()) {
    const metrics = context.measureText(line);
    const width = canSpace ? metrics.width : widthOf(context, line, tracking);
    const free = layer.w - width + (layer.align === "right" ? tracking : 0);
    let x = layer.align === "center" ? free / 2 : layer.align === "right" ? free : 0;
    const y = i * lineHeight + lineHeight / 2 + size * 0.34;

    if (canSpace || tracking === 0) {
      context.fillText(line, x, y);
      continue;
    }

    for (const letter of line) {
      context.fillText(letter, x, y);
      x += context.measureText(letter).width + tracking;
    }
  }

  if (canSpace) {
    context.letterSpacing = "0px";
  }
}
