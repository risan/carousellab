import { random } from "./random";
import type { BackdropKind, Palette } from "./types";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface BackdropJob {
  kind: BackdropKind;
  palette: Palette;
  seed: number;
  /** The size of the whole carousel. Everything is drawn in its places, so slides meet without a seam. */
  width: number;
  height: number;
  /** The part that is visible. */
  from: number;
  to: number;
  photo?: CanvasImageSource & { width: number; height: number };
}

/** The ones to choose from. Projects of the first version can still have one of the others. */
export const BACKDROPS: Partial<Record<BackdropKind, string>> = {
  plain: "Plain",
  paper: "Paper",
  grid: "Grid",
  ruled: "Ruled",
  dots: "Dots",
  checks: "Checks",
  stripes: "Stripes",
  blur: "Your photo",
};

let grain: HTMLCanvasElement | undefined;

/** Fine noise in a tile that repeats without a visible edge. */
function grainTile(): HTMLCanvasElement {
  if (grain) {
    return grain;
  }

  grain = document.createElement("canvas");
  grain.width = 256;
  grain.height = 256;
  const context = grain.getContext("2d")!;
  const image = context.createImageData(256, 256);
  const next = random(7);

  for (let i = 0; i < image.data.length; i += 4) {
    const dark = next() < 0.5;
    image.data.fill(dark ? 0 : 255, i, i + 3);
    image.data[i + 3] = next() ** 3 * 34;
  }

  context.putImageData(image, 0, 0);

  return grain;
}

const TAU = Math.PI * 2;

function lines(context: Context, job: BackdropJob, step: number, across: boolean): void {
  context.lineWidth = 2;
  context.beginPath();

  // Starts in the middle, so the space at the top and at the bottom is the same.
  for (let y = (job.height / 2) % step; y < job.height; y += step) {
    context.moveTo(job.from, y);
    context.lineTo(job.to, y);
  }

  if (across) {
    for (let x = Math.floor(job.from / step) * step + step / 2; x < job.to; x += step) {
      context.moveTo(x, 0);
      context.lineTo(x, job.height);
    }
  }

  context.stroke();
}

/** A line of slow waves that never repeats in a visible way. */
function wander(seed: number, parts: [length: number, height: number][]): (x: number) => number {
  const next = random(seed);
  const waves = parts.map(([length, height]) => ({ length, height, phase: next() * TAU }));

  return (x) =>
    waves.reduce(
      (sum, { length, height, phase }) => sum + Math.sin((x / length) * TAU + phase) * height,
      0,
    );
}

function area(context: Context, job: BackdropJob, top: (x: number) => number): void {
  context.beginPath();
  context.moveTo(job.from - 20, job.height);

  for (let x = job.from - 20; x <= job.to + 20; x += 10) {
    context.lineTo(x, top(x));
  }

  context.lineTo(job.to + 20, job.height);
  context.fill();
}

function ribbon(context: Context, job: BackdropJob): void {
  const H = job.height;

  for (const [color, seed, width, middle] of [
    [job.palette.soft, 3, H * 0.2, 0.62],
    [job.palette.accent, 1, H * 0.115, 0.42],
  ] as const) {
    const y = wander(job.seed * 5 + seed, [
      [2300, H * 0.26],
      [1370, H * 0.1],
    ]);
    context.beginPath();

    for (let x = job.from - 400; x <= job.to + 400; x += 12) {
      context.lineTo(x, H * middle + y(x));
    }

    context.strokeStyle = color;
    context.lineWidth = width;
    context.lineJoin = "round";
    context.stroke();
  }
}

function glow(context: Context, job: BackdropJob): void {
  const next = random(job.seed + 11);
  const colors = [job.palette.soft, job.palette.accent, job.palette.soft, job.palette.soft];
  let i = 0;

  for (let x = -200; x < job.width + 400; x += 420) {
    const radius = job.height * (0.4 + next() * 0.32);
    const cx = x + next() * 260;
    const cy = next() * job.height;
    const color = colors[i++ % colors.length]!;

    if (cx + radius < job.from || cx - radius > job.to) {
      continue;
    }

    const light = context.createRadialGradient(cx, cy, 0, cx, cy, radius);
    // Many small steps, because two would show where the light ends.
    for (let step = 0; step <= 8; step++) {
      const t = step / 8;
      const alpha = Math.round(Math.cos((t * Math.PI) / 2) ** 2 * 190);
      light.addColorStop(t, `${color}${alpha.toString(16).padStart(2, "0")}`);
    }

    context.fillStyle = light;
    context.fillRect(cx - radius, cy - radius, 2 * radius, 2 * radius);
  }
}

const blurred = new WeakMap<object, HTMLCanvasElement>();

/** Shrinks the photo to a few pixels and lets the browser smooth them. Safari has no blur filter for canvas. */
function tinyPhoto(photo: NonNullable<BackdropJob["photo"]>): HTMLCanvasElement {
  const known = blurred.get(photo);

  if (known) {
    return known;
  }

  let source: CanvasImageSource = photo;
  let size: [number, number] = [photo.width, photo.height];
  let canvas!: HTMLCanvasElement;

  for (const width of [96, 24, 10, 24, 96, 300]) {
    canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = Math.round(width * 0.8);
    const context = canvas.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(source, 0, 0, size[0], size[1], 0, 0, canvas.width, canvas.height);
    source = canvas;
    size = [canvas.width, canvas.height];
  }

  blurred.set(photo, canvas);

  return canvas;
}

function blur(context: Context, job: BackdropJob): void {
  if (!job.photo) {
    return;
  }

  const tile = tinyPhoto(job.photo);
  const span = 3240;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  // Every second one is mirrored, so they meet in the same colours.
  for (let i = Math.floor(job.from / span); i * span < job.to; i++) {
    context.save();
    context.translate(i % 2 ? (i + 1) * span : i * span, 0);
    context.scale(i % 2 ? -1 : 1, 1);
    context.drawImage(tile, 0, 0, tile.width, tile.height, -1, -1, span + 2, job.height + 2);
    context.restore();
  }

  context.globalAlpha = 0.22;
  context.fillStyle = job.palette.paper;
  context.fillRect(job.from, 0, job.to - job.from, job.height);
  context.globalAlpha = 1;
}

export function drawBackdrop(context: Context, job: BackdropJob): void {
  const { kind, palette, from, to, height: H } = job;
  context.save();
  context.fillStyle = palette.paper;
  context.fillRect(from, 0, to - from, H);
  context.strokeStyle = palette.soft;
  context.fillStyle = palette.soft;

  switch (kind) {
    case "grid":
      lines(context, job, 54, true);
      break;
    case "ruled":
      lines(context, job, 67.5, false);
      break;
    case "dots":
      context.beginPath();

      for (let x = Math.floor(from / 54) * 54; x <= to + 54; x += 54) {
        for (let y = (H / 2) % 54; y < H; y += 54) {
          context.moveTo(x + 32, y);
          context.arc(x + 27, y, 5, 0, TAU);
        }
      }

      context.fill();
      break;
    case "ribbon":
      ribbon(context, job);
      break;
    case "waves":
      for (let i = 0; i < 5; i++) {
        const y = wander(job.seed, [
          [1620, H * 0.035],
          [2700, H * 0.035],
        ]);
        context.fillStyle = i === 4 ? palette.accent : i % 2 ? palette.soft : palette.paper;
        area(context, job, (x) => H * (0.27 + i * 0.165) + y(x + i * 90));
      }

      break;
    case "hills":
      area(
        context,
        job,
        (x) =>
          H * 0.66 +
          wander(job.seed + 1, [
            [2900, H * 0.09],
            [1700, H * 0.05],
          ])(x),
      );
      context.fillStyle = palette.accent;
      area(
        context,
        job,
        (x) =>
          H * 0.84 +
          wander(job.seed + 2, [
            [2300, H * 0.07],
            [1300, H * 0.03],
          ])(x),
      );
      break;
    case "glow":
      glow(context, job);
      break;
    case "checks":
      for (let column = Math.floor(from / 135); column * 135 < to; column++) {
        for (let row = 0; row * 135 < H; row++) {
          if ((column + row) % 2 === 0) {
            context.fillRect(column * 135, row * 135, 135, 135);
          }
        }
      }

      break;
    case "stripes":
      for (let x = Math.floor(from / 135) * 135; x < to; x += 135) {
        context.fillRect(x, 0, 67.5, H);
      }

      break;
    case "blur":
      blur(context, job);
      break;
  }

  if (kind !== "plain") {
    const pattern = context.createPattern(grainTile(), "repeat")!;
    context.fillStyle = pattern;
    // Small previews would show the noise much stronger than the finished picture.
    context.globalAlpha =
      Math.min(1, context.getTransform().a * 1.4) * (kind === "paper" ? 0.8 : 0.55);
    context.fillRect(from, 0, to - from, H);
  }

  context.restore();
}
