import type { Rect } from "./geometry";
import { random } from "./random";
import type { FrameKind, Palette } from "./types";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

export const FRAMES: Record<FrameKind, string> = {
  none: "Plain",
  round: "Rounded",
  arch: "Arch",
  oval: "Oval",
  print: "Print",
  mat: "Gallery mat",
  instant: "Instant",
  stamp: "Stamp",
  torn: "Torn",
  keyline: "Keyline",
  film: "Film",
};

/** Frames that look like paper, which is always white, whatever the palette is. */
const PAPER = "#fdfcf9";
const FILM = "#141110";

/** Where the photo goes in a frame of this size. */
export function innerRect(frame: FrameKind, w: number, h: number): Rect {
  const short = Math.min(w, h);
  const inset = (x: number, top = x, bottom = top): Rect => ({
    x,
    y: top,
    w: w - 2 * x,
    h: h - top - bottom,
  });

  switch (frame) {
    case "print":
      return inset(short * 0.045);
    case "mat":
      return inset(short * 0.13);
    case "instant":
      return inset(short * 0.06, short * 0.065, short * 0.21);
    case "stamp":
      return inset(short * 0.075);
    case "torn":
      return inset(short * 0.035);
    case "keyline":
      return inset(short * 0.035);
    case "film":
      return inset(w * 0.02, h * 0.15);
    default:
      return inset(0);
  }
}

/** The outer edge of a frame. */
function outline(frame: FrameKind, w: number, h: number): Path2D {
  const path = new Path2D();
  const short = Math.min(w, h);

  switch (frame) {
    case "round":
      path.roundRect(0, 0, w, h, short * 0.07);
      break;
    case "arch": {
      const radius = Math.min(w / 2, h);
      path.moveTo(0, h);
      path.lineTo(0, radius);
      path.ellipse(w / 2, radius, w / 2, radius, 0, Math.PI, 0);
      path.lineTo(w, h);
      path.closePath();
      break;
    }
    case "oval":
      path.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
      break;
    case "instant":
    case "print":
      path.roundRect(0, 0, w, h, short * 0.008);
      break;
    case "stamp":
      perforated(path, w, h);
      break;
    case "torn":
      torn(path, w, h);
      break;
    default:
      path.rect(0, 0, w, h);
  }

  return path;
}

function perforated(path: Path2D, w: number, h: number): void {
  const pitch = Math.min(w, h) * 0.055;
  const across = Math.round(w / pitch);
  const down = Math.round(h / pitch);
  const radius = pitch * 0.28;
  path.moveTo(0, 0);

  for (let i = 1; i < across; i++) {
    path.arc((i * w) / across, 0, radius, Math.PI, 0, true);
  }

  path.lineTo(w, 0);

  for (let i = 1; i < down; i++) {
    path.arc(w, (i * h) / down, radius, -Math.PI / 2, Math.PI / 2, true);
  }

  path.lineTo(w, h);

  for (let i = across - 1; i > 0; i--) {
    path.arc((i * w) / across, h, radius, 0, Math.PI, true);
  }

  path.lineTo(0, h);

  for (let i = down - 1; i > 0; i--) {
    path.arc(0, (i * h) / down, radius, Math.PI / 2, -Math.PI / 2, true);
  }

  path.closePath();
}

function torn(path: Path2D, w: number, h: number): void {
  const next = random(Math.round(w * 7 + h * 13));
  const step = Math.min(w, h) * 0.022;
  const depth = step * 0.55;
  let wander = 0;
  const edge = () => {
    wander = wander * 0.75 + (next() - 0.5) * depth;

    return Math.max(0, Math.min(depth * 2, depth * 0.6 + wander + next() * depth * 0.6));
  };
  const along = (length: number, place: (at: number, d: number) => [number, number]) => {
    const count = Math.round(length / step);

    for (let i = 0; i <= count; i++) {
      path.lineTo(...place((i / count) * length, edge()));
    }
  };

  path.moveTo(0, 0);
  along(w, (at, d) => [at, d]);
  along(h, (at, d) => [w - d, at]);
  along(w, (at, d) => [w - at, h - d]);
  along(h, (at, d) => [d, h - at]);
  path.closePath();
}

/** Holes along one edge of 35mm film. */
export function sprockets(context: Context, x: number, y: number, w: number, pitch: number): void {
  const size = { w: pitch * 0.5, h: pitch * 0.62 };
  const count = Math.round(w / pitch);
  context.beginPath();

  for (let i = 0; i < count; i++) {
    context.roundRect(
      x + ((i + 0.5) * w) / count - size.w / 2,
      y - size.h / 2,
      size.w,
      size.h,
      pitch * 0.12,
    );
  }

  context.fill();
}

interface FrameJob {
  frame: FrameKind;
  w: number;
  h: number;
  shadow: boolean;
  /** Pixels per unit. Canvas shadows ignore every other scale. */
  scale: number;
  palette: Palette;
  drawInside: (inner: Rect) => void;
}

/** Draws a frame that starts at 0, 0, with whatever `drawInside` puts into it. */
export function drawFrame(context: Context, job: FrameJob): void {
  const { frame, w, h, palette, scale } = job;
  const short = Math.min(w, h);
  const inner = innerRect(frame, w, h);
  const edge = outline(frame, w, h);

  if (job.shadow) {
    // Two shadows, as in daylight: a sharp one where the paper lies and a wide, faint one.
    for (const [blur, offset, alpha] of [
      [0.012, 0.004, 0.2],
      [0.07, 0.03, 0.2],
    ] as const) {
      context.save();
      context.shadowColor = `rgb(20 12 8 / ${alpha})`;
      context.shadowBlur = short * blur * scale;
      context.shadowOffsetY = short * offset * scale;
      context.fillStyle = PAPER;
      context.fill(edge);
      context.restore();
    }
  }

  if (frame === "keyline") {
    context.strokeStyle = palette.ink;
    context.lineWidth = Math.max(2, short * 0.004);
    context.strokeRect(0, 0, w, h);
  } else if (frame === "film") {
    context.fillStyle = FILM;
    context.fill(edge);
    context.fillStyle = palette.paper === FILM ? "#3a3532" : palette.paper;
    const pitch = h * 0.085;
    sprockets(context, 0, h * 0.07, w, pitch);
    sprockets(context, 0, h * 0.93, w, pitch);
  } else if (["print", "mat", "instant", "stamp", "torn"].includes(frame)) {
    context.fillStyle = PAPER;
    context.fill(edge);
  }

  context.save();

  if (["round", "arch", "oval"].includes(frame)) {
    context.clip(edge);
  } else {
    context.beginPath();
    context.rect(inner.x, inner.y, inner.w, inner.h);
    context.clip();
  }

  job.drawInside(inner);
  context.restore();

  if (frame === "mat") {
    // The cut edge of the cardboard, lit from above.
    context.lineWidth = Math.max(1.5, short * 0.005);
    context.strokeStyle = "rgb(60 50 40 / 0.22)";
    context.strokeRect(inner.x, inner.y, inner.w, inner.h);
  }
}
