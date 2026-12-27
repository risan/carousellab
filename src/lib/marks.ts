import { sprockets } from "./frames";
import { random } from "./random";
import type { MarkKind } from "./types";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface Mark {
  name: string;
  /** Width and height of a new one. */
  size: [number, number];
  draw: (context: Context, w: number, h: number) => void;
}

/** Drawings by hand, in a square of 100 x 100 that is stretched to the box. */
const sketch =
  (path: string, weight = 5) =>
  (context: Context, w: number, h: number) => {
    const shape = new Path2D();
    shape.addPath(new Path2D(path), new DOMMatrix().scale(w / 100, h / 100));
    context.lineWidth = (Math.min(w, h) * weight) / 100;
    context.lineCap = "round";
    context.lineJoin = "round";
    context.stroke(shape);
  };
const solid = (path: string) => (context: Context, w: number, h: number) => {
  const shape = new Path2D();
  shape.addPath(new Path2D(path), new DOMMatrix().scale(w / 100, h / 100));
  context.fill(shape);
};

function tape(context: Context, w: number, h: number): void {
  const next = random(Math.round(w + h));
  const teeth = 9;
  context.save();
  context.globalAlpha *= 0.82;
  context.beginPath();

  for (let i = 0; i <= teeth; i++) {
    context.lineTo((i % 2 ? 0 : h * 0.09) + next() * h * 0.03, (i / teeth) * h);
  }

  for (let i = teeth; i >= 0; i--) {
    context.lineTo(w - (i % 2 ? 0 : h * 0.09) - next() * h * 0.03, (i / teeth) * h);
  }

  context.closePath();
  context.fill();
  context.clip();
  context.fillStyle = "rgb(255 255 255 / 0.16)";

  for (let x = 0; x < w; x += h * 0.35) {
    context.fillRect(x + next() * h * 0.2, 0, h * 0.05 + next() * h * 0.06, h);
  }

  context.restore();
}

/** A string that hangs from pins. The pins are one slide apart, so it goes on from slide to slide. */
export const STRING_SPAN = 1080;
export const stringDrop = (x: number, h: number): number => {
  const t = (((x % STRING_SPAN) + STRING_SPAN) % STRING_SPAN) / STRING_SPAN;

  return h * 4 * t * (1 - t);
};

function string(context: Context, w: number, h: number): void {
  context.beginPath();

  for (let x = 0; x <= w; x += 12) {
    context.lineTo(x, stringDrop(x, h));
  }

  context.lineWidth = 4;
  context.stroke();
}

function barcode(context: Context, w: number, h: number): void {
  const next = random(5);
  const unit = w / 110;

  for (let x = 0; x < 109;) {
    const bar = Math.min(110 - x, 1 + Math.floor(next() * 3));
    context.fillRect(x * unit, 0, bar * unit, h);
    x += bar + 1 + Math.floor(next() * 3);
  }
}

function filmstrip(context: Context, w: number, h: number): void {
  const holes = context.fillStyle;
  context.fillStyle = "#1f1a17";
  context.fillRect(0, 0, w, h);
  context.fillStyle = holes;
  // 1080 / 27 = 40, so the holes of two strips next to each other keep their distance.
  sprockets(context, 0, h * 0.068, w, 40);
  sprockets(context, 0, h * 0.932, w, 40);
}

function clip(context: Context, w: number, h: number): void {
  context.save();
  context.beginPath();
  context.roundRect(0, 0, w, h, w * 0.18);
  context.fill();
  context.fillStyle = "rgb(0 0 0 / 0.16)";
  context.fillRect(w * 0.46, 0, w * 0.08, h);
  context.fillStyle = "rgb(0 0 0 / 0.35)";
  context.fillRect(0, h * 0.3, w, h * 0.07);
  context.restore();
}

export const MARKS: Record<MarkKind, Mark> = {
  tape: { name: "Tape", size: [230, 66], draw: tape },
  circle: {
    name: "Circle",
    size: [420, 300],
    draw: sketch(
      "M62 6C30 0 4 20 4 50c0 32 26 46 52 45 28-1 42-22 40-47C94 20 66 4 38 9 20 12 9 24 7 40",
      2.6,
    ),
  },
  underline: {
    name: "Underline",
    size: [420, 56],
    draw: sketch("M2 40C30 18 66 14 98 22 70 30 44 42 26 66 48 54 70 52 88 60", 11),
  },
  arrow: {
    name: "Arrow",
    size: [230, 200],
    draw: sketch("M6 16C22 66 52 84 92 76M70 56C78 64 86 71 93 76 85 82 78 88 73 97", 4),
  },
  star: {
    name: "Star",
    size: [150, 150],
    draw: solid("M50 3 63 34 97 37 71 59 80 93 50 75 20 93 29 59 3 37 37 34Z"),
  },
  sparkle: {
    name: "Sparkle",
    size: [150, 150],
    draw: solid("M50 0C53 34 66 47 100 50 66 53 53 66 50 100 47 66 34 53 0 50 34 47 47 34 50 0Z"),
  },
  heart: {
    name: "Heart",
    size: [150, 140],
    draw: solid(
      "M50 94C22 72 4 54 4 32 4 14 17 5 29 5c10 0 17 6 21 14C54 11 61 5 71 5c13 0 25 10 25 27 0 22-18 40-46 62Z",
    ),
  },
  flower: {
    name: "Flower",
    size: [170, 170],
    draw: (context, w, h) => {
      context.save();
      context.translate(w / 2, h / 2);
      context.scale(w / 100, h / 100);

      for (let i = 0; i < 8; i++) {
        context.rotate(Math.PI / 4);
        context.beginPath();
        context.ellipse(0, -31, 10.5, 19, 0, 0, Math.PI * 2);
        context.fill();
      }

      context.restore();
    },
  },
  sun: {
    name: "Sun",
    size: [190, 190],
    draw: (context, w, h) => {
      context.save();
      context.translate(w / 2, h / 2);
      context.scale(w / 100, h / 100);
      context.beginPath();
      context.arc(0, 0, 21, 0, Math.PI * 2);
      context.fill();
      context.lineWidth = 5;
      context.lineCap = "round";

      for (let i = 0; i < 12; i++) {
        context.rotate(Math.PI / 6);
        context.beginPath();
        context.moveTo(0, -31);
        context.lineTo(0, -45);
        context.stroke();
      }

      context.restore();
    },
  },
  smile: {
    name: "Smile",
    size: [160, 160],
    draw: sketch(
      "M52 5C24 4 5 24 5 50c0 27 20 45 46 45 27 0 44-20 44-46C95 24 77 6 50 5M35 36v8M64 35v9M28 60c10 18 34 19 45-1",
      5.5,
    ),
  },
  cross: {
    name: "Cross",
    size: [120, 120],
    draw: sketch("M10 12C34 36 62 64 91 90M88 9C64 36 38 62 11 92", 9),
  },
  clip: { name: "Peg", size: [34, 92], draw: clip },
  disc: {
    name: "Disc",
    size: [420, 420],
    draw: (context, w, h) => {
      context.beginPath();
      context.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      context.fill();
    },
  },
  block: { name: "Block", size: [420, 420], draw: (context, w, h) => context.fillRect(0, 0, w, h) },
  line: { name: "Line", size: [420, 4], draw: (context, w, h) => context.fillRect(0, 0, w, h) },
  barcode: { name: "Barcode", size: [600, 130], draw: barcode },
  string: { name: "String", size: [2160, 90], draw: string },
  filmstrip: { name: "Film strip", size: [2160, 440], draw: filmstrip },
};

/** The ones that people add by hand. The others are parts of a design. */
export const DRAWINGS: MarkKind[] = [
  "tape",
  "circle",
  "underline",
  "arrow",
  "sparkle",
  "star",
  "heart",
  "flower",
  "sun",
  "smile",
  "cross",
  "disc",
  "block",
  "line",
  "barcode",
  "filmstrip",
];
