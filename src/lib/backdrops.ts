import { WIDTH } from "./formats";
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
export const BACKDROPS: { name: string; kinds: Partial<Record<BackdropKind, string>> }[] = [
  {
    name: "Paper",
    kinds: {
      plain: "Plain",
      paper: "Paper",
      wash: "Soft wash",
      flecks: "Recycled",
      fibres: "Handmade",
      crumple: "Crumpled",
      linen: "Linen",
      torn: "Torn",
      blur: "Your photo",
    },
  },
  {
    name: "Lines",
    kinds: {
      grid: "Grid",
      graph: "Graph paper",
      ruled: "Ruled",
      notebook: "Notebook",
      columns: "Columns",
      crosses: "Crosses",
      pinstripe: "Pinstripe",
      flow: "Silk lines",
      contours: "Contours",
    },
  },
  {
    name: "Pattern",
    kinds: {
      dots: "Dots",
      halftone: "Halftone",
      terrazzo: "Terrazzo",
      glow: "Aura glow",
      arches: "Arch tiles",
      checks: "Checks",
      gingham: "Gingham",
      stripes: "Stripes",
      diagonal: "Diagonal",
      blocks: "Blocks",
      circles: "Circles",
      split: "Two halves",
    },
  },
];

let grain: HTMLCanvasElement | undefined;

/** Fine noise in a 512px tile that repeats without a visible edge or pattern cadence. */
function grainTile(): HTMLCanvasElement {
  if (grain) {
    return grain;
  }

  const size = 512;
  grain = document.createElement("canvas");
  grain.width = size;
  grain.height = size;
  const context = grain.getContext("2d")!;
  const image = context.createImageData(size, size);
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

function lines(context: Context, job: BackdropJob, step: number, across: boolean, width = 2): void {
  context.lineWidth = width;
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

/** Calls back for each cell of a grid that can be seen. The numbers from "next" belong to the cell, not to the slide. */
function cells(
  job: BackdropJob,
  size: number,
  salt: number,
  draw: (x: number, y: number, next: () => number, column: number, row: number) => void,
): void {
  for (let column = Math.floor(job.from / size) - 1; column * size < job.to + size; column++) {
    for (let row = -1; row * size < job.height + size; row++) {
      draw(
        column * size,
        row * size,
        random((column + 5) * 7919 + row * 104729 + salt + job.seed * 31),
        column,
        row,
      );
    }
  }
}

/** Small bits of other paper, as in recycled board. */
function flecks(context: Context, job: BackdropJob): void {
  for (const [color, size, alpha, salt] of [
    [job.palette.ink, 60, 0.5, 1],
    [job.palette.accent, 170, 0.8, 2],
    [job.palette.soft, 48, 1, 3],
  ] as const) {
    context.fillStyle = color;
    context.globalAlpha = alpha;
    context.beginPath();
    cells(job, size, salt, (x, y, next) => {
      const [cx, cy] = [x + next() * size, y + next() * size];
      const [w, h] = [1.5 + next() ** 3 * 6, 1.2 + next() * 2.2];
      const angle = next() * Math.PI;
      context.moveTo(cx + Math.cos(angle) * w, cy + Math.sin(angle) * w);
      context.ellipse(cx, cy, w, h, angle, 0, TAU);
    });
    context.fill();
  }

  context.globalAlpha = 1;
}

/** Long thin threads, as in handmade paper. */
function fibres(context: Context, job: BackdropJob): void {
  context.lineCap = "round";

  for (const [color, size, width, alpha, salt] of [
    [job.palette.soft, 74, 3.4, 1, 4],
    [job.palette.ink, 210, 1.6, 0.3, 5],
    [job.palette.accent, 390, 2.4, 0.65, 6],
  ] as const) {
    context.strokeStyle = color;
    context.globalAlpha = alpha;
    context.lineWidth = width;
    context.beginPath();
    cells(job, size, salt, (x, y, next) => {
      const [cx, cy] = [x + next() * size, y + next() * size];
      const at = () => (next() - 0.5) * 110;
      context.moveTo(cx, cy);
      context.bezierCurveTo(cx + at(), cy + at(), cx + at(), cy + at(), cx + at(), cy + at());
    });
    context.stroke();
  }

  context.globalAlpha = 1;
}

/** Chips of stone. */
function terrazzo(context: Context, job: BackdropJob): void {
  const colors = [job.palette.soft, job.palette.accent, job.palette.soft, job.palette.ink];
  cells(job, 118, 7, (x, y, next) => {
    const [cx, cy] = [x + 20 + next() * 78, y + 20 + next() * 78];
    const radius = 12 + next() ** 2 * 40;
    const corners = 4 + Math.floor(next() * 3);
    const turn = next() * TAU;
    context.fillStyle = colors[Math.floor(next() * colors.length)]!;
    context.beginPath();

    for (let i = 0; i < corners; i++) {
      const angle = turn + ((i + next() * 0.55) / corners) * TAU;
      const far = radius * (0.7 + next() * 0.45);
      context.lineTo(cx + Math.cos(angle) * far, cy + Math.sin(angle) * far * 0.8);
    }

    context.closePath();
    context.fill();
  });
}

/** Lines of the same height, as on a map of mountains. The lines are remembered, because they take long to find. */
const maps = new Map<string, Path2D>();

function contours(context: Context, job: BackdropJob): void {
  const key = [job.seed, job.from, job.to, job.height].join();
  let path = maps.get(key);

  if (!path) {
    path = contourLines(job);

    if (maps.size > 40) {
      maps.clear();
    }

    maps.set(key, path);
  }

  context.lineWidth = 3;
  context.lineCap = "round";
  context.stroke(path);
}

function contourLines({ seed, from, to, height }: BackdropJob): Path2D {
  const next = random(seed * 13 + 3);
  const waves = Array.from({ length: 9 }, (_, i) => {
    const angle = next() * TAU;
    const length = 2300 / (1 + i * 0.55);

    return {
      x: (Math.cos(angle) / length) * TAU,
      y: (Math.sin(angle) / length) * TAU,
      phase: next() * TAU,
      size: 1 / (1 + i * 0.5),
    };
  });
  const land = (x: number, y: number) =>
    waves.reduce(
      (sum, wave) => sum + Math.sin(x * wave.x + y * wave.y + wave.phase) * wave.size,
      0,
    );
  const path = new Path2D();
  const step = 12;
  // One more on both sides, because a line is wider than its middle.
  const first = Math.floor(from / step - 1) * step;
  const columns = Math.ceil((to - first) / step) + 2;
  const rows = Math.ceil(height / step) + 1;
  const heights = Array.from({ length: columns * rows }, (_, i) =>
    land(first + (i % columns) * step, Math.floor(i / columns) * step),
  );

  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < columns - 1; column++) {
      const at = row * columns + column;
      const [x, y] = [first + column * step, row * step];
      // The corners of this cell, clockwise from the upper left one.
      const corners = [
        [x, y, heights[at]!],
        [x + step, y, heights[at + 1]!],
        [x + step, y + step, heights[at + columns + 1]!],
        [x, y + step, heights[at + columns]!],
      ] as const;
      const low = Math.min(...corners.map(([, , h]) => h));
      const high = Math.max(...corners.map(([, , h]) => h));

      for (let level = Math.ceil(low / 0.34) * 0.34; level < high; level += 0.34) {
        let isLine = false;

        for (const [i, [ax, ay, a]] of corners.entries()) {
          const [bx, by, b] = corners[(i + 1) % 4]!;

          if (a < level !== b < level) {
            const t = (level - a) / (b - a);
            path[isLine ? "lineTo" : "moveTo"](ax + (bx - ax) * t, ay + (by - ay) * t);
            isLine = !isLine;
          }
        }
      }
    }
  }

  return path;
}

let creases: HTMLCanvasElement | undefined;

/**
 * Crisp 1:1 high-resolution crumpled paper folds using toroidal Worley cellular planes with smooth sub-pixel crease
 * anti-aliasing so edges never pixelate or blur on full slides or 2x exports.
 */
function creaseTile(): HTMLCanvasElement {
  if (creases) {
    return creases;
  }

  const [w, h] = [1080, 960];
  const next = random(12);
  const layers = [
    [3, 3, 0.72],
    [6, 5, 0.62],
    [10, 9, 0.34],
  ].map(([cols, rows, strength]) => {
    const cellW = w / cols!;
    const cellH = h / rows!;
    const points = new Float32Array(cols! * rows! * 2);

    for (let gy = 0; gy < rows!; gy++) {
      for (let gx = 0; gx < cols!; gx++) {
        const idx = (gy * cols! + gx) * 2;
        points[idx] = (gx + 0.14 + next() * 0.72) * cellW;
        points[idx + 1] = (gy + 0.14 + next() * 0.72) * cellH;
      }
    }

    return {
      cols: cols!,
      rows: rows!,
      cellW,
      cellH,
      depth: strength! / Math.sqrt(cellW * cellH),
      points,
    };
  });

  creases = document.createElement("canvas");
  creases.width = w;
  creases.height = h;
  const context = creases.getContext("2d")!;
  const image = context.createImageData(w, h);
  const data = image.data;

  for (let y = 0; y < h; y++) {
    const v = (y / h) * TAU;
    const sin2v = Math.sin(2 * v);
    const cos2v = Math.cos(2 * v);

    for (let x = 0; x < w; x++) {
      const u = (x / w) * TAU;
      // Gentle organic warp so paper folds bend subtly instead of sitting on straight polygons.
      const px =
        (x + 14 * (sin2v * Math.cos(u) + cos2v * Math.sin(u)) + 8 * Math.sin(4 * v - 2 * u) + w) %
        w;
      const py = (y + 14 * Math.sin(2 * u - v) + 8 * Math.sin(3 * u + 3 * v) + h) % h;
      let light = 0;

      for (const { cols, rows, cellW, cellH, depth, points } of layers) {
        const baseX = Math.floor(px / cellW);
        const baseY = Math.floor(py / cellH);
        let d1 = Infinity;
        let d2 = Infinity;
        let lean1 = 0;
        let lean2 = 0;

        for (let oy = -1; oy <= 1; oy++) {
          const gy = (baseY + oy + rows) % rows;

          for (let ox = -1; ox <= 1; ox++) {
            const gx = (baseX + ox + cols) % cols;
            const idx = (gy * cols + gx) * 2;
            let dx = px - points[idx]!;
            let dy = py - points[idx + 1]!;
            if (dx > w * 0.5) {
              dx -= w;
            } else if (dx < -w * 0.5) {
              dx += w;
            }

            if (dy > h * 0.5) {
              dy -= h;
            } else if (dy < -h * 0.5) {
              dy += h;
            }

            const dist = dx * dx + dy * dy;

            if (dist < d1) {
              d2 = d1;
              lean2 = lean1;
              d1 = dist;
              lean1 = dx * 0.6 + dy * 0.8;
            } else if (dist < d2) {
              d2 = dist;
              lean2 = dx * 0.6 + dy * 0.8;
            }
          }
        }

        // Smooth sub-pixel anti-aliasing across the crease ridge plus a crisp light glint along the fold.
        const gap = Math.sqrt(d2) - Math.sqrt(d1);
        const blend = gap >= 3 ? 1 : (gap / 3) * (gap / 3) * (3 - (2 * gap) / 3);
        const smoothLean = lean1 * (0.5 + 0.5 * blend) + lean2 * (0.5 - 0.5 * blend);
        const ridge = gap < 6 ? Math.exp(-gap * 0.55) * 0.14 : 0;
        light += smoothLean * depth + ridge;
      }

      const i = (y * w + x) * 4;
      const isLight = light > 0;
      const shade = isLight ? 255 : 0;
      data[i] = shade;
      data[i + 1] = shade;
      data[i + 2] = shade;
      data[i + 3] = Math.min(1, Math.abs(light)) * (isLight ? 58 : 34);
    }
  }

  context.putImageData(image, 0, 0);

  return creases;
}

function crumple(context: Context, job: BackdropJob): void {
  const tile = creaseTile();
  const [w, h] = [tile.width, tile.height];
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";

  for (let column = Math.floor(job.from / w); column * w < job.to; column++) {
    for (let y = 0; y < job.height; y += h) {
      context.drawImage(tile, column * w, y, w, h);
    }
  }
}

/** Threads that go over and under each other. */
function linen(context: Context, job: BackdropJob): void {
  const step = 9;

  for (const isUp of [false, true]) {
    const [start, end] = isUp ? [job.from, job.to] : [0, job.height];

    for (let i = Math.floor(start / step); i * step < end; i++) {
      const next = random(i * 37 + (isUp ? 11 : 5) + job.seed);
      context.globalAlpha = 0.2 + next() * 0.55;
      const width = 2 + next() * 3.5;
      context.fillRect(
        isUp ? i * step : job.from,
        isUp ? 0 : i * step,
        isUp ? width : job.to - job.from,
        isUp ? job.height : width,
      );
    }
  }

  context.globalAlpha = 1;
}

/** Another paper on the lower part, with a torn white edge that goes on from slide to slide. */
function torn(context: Context, job: BackdropJob): void {
  const H = job.height;
  const slow = wander(job.seed + 21, [
    [1900, H * 0.02],
    [830, H * 0.011],
    [210, 5],
    [67, 3],
  ]);
  const rough = (x: number, salt: number) => (random(x * 13 + salt)() - 0.5) * 7;
  const start = Math.floor(job.from / 6) * 6 - 36;
  const sheet = (dy: number, salt: number) => {
    context.beginPath();
    context.moveTo(start, H);

    for (let x = start; x <= job.to + 36; x += 6) {
      const edge = salt ? 11 * Math.sin(x / 47) + 7 * Math.sin(x / 19 + 2) : 0;
      context.lineTo(x, H * 0.6 + slow(x) + dy + edge + rough(x, salt));
    }

    context.lineTo(job.to + 36, H);
    context.closePath();
    context.fill();
  };
  context.fillStyle = "rgb(0 0 0 / 0.045)";

  for (const lift of [18, 11, 5]) {
    sheet(-lift, 0);
  }

  context.fillStyle = "#ffffff";
  sheet(0, 0);
  context.fillStyle = job.palette.soft;
  sheet(25, 1);
}

/** Large blocks of colour with quarter circles. No two slides look the same. */
function blocks(context: Context, job: BackdropJob): void {
  const size = 540;
  const colors = [job.palette.soft, job.palette.soft, job.palette.accent];
  cells(job, size, 9, (x, y, next) => {
    const kind = Math.floor(next() * 5);
    context.fillStyle = colors[Math.floor(next() * colors.length)]!;

    if (kind === 0) {
      context.fillRect(x, y, size, size);
    } else if (kind < 4) {
      const turn = Math.floor(next() * 4);
      const corner = [
        [x, y],
        [x + size, y],
        [x + size, y + size],
        [x, y + size],
      ][turn]!;
      context.beginPath();
      context.moveTo(corner[0]!, corner[1]!);
      context.arc(corner[0]!, corner[1]!, size, (turn * TAU) / 4, ((turn + 1) * TAU) / 4);
      context.fill();
    }
  });
}

/** Soft multi-layered studio watercolor / alabaster wash flowing seamlessly across slides. */
function wash(context: Context, job: BackdropJob): void {
  const next = random(job.seed + 29);

  for (let x = -300; x < job.width + 600; x += 520) {
    const rx = job.height * (0.48 + next() * 0.34);
    const cx = x + next() * 280;
    const cy = job.height * (0.15 + next() * 0.7);

    if (cx + rx < job.from || cx - rx > job.to) {
      continue;
    }

    const grad = context.createRadialGradient(cx, cy, 0, cx, cy, rx);

    for (let step = 0; step <= 6; step++) {
      const t = step / 6;
      const alpha = Math.round(Math.cos((t * Math.PI) / 2) ** 2 * 145);
      grad.addColorStop(t, `${job.palette.soft}${alpha.toString(16).padStart(2, "0")}`);
    }

    context.fillStyle = grad;
    context.fillRect(cx - rx, cy - rx, 2 * rx, 2 * rx);
  }
}

/** Swiss editorial 6-column grid guides with crisp top and bottom margin hairlines per slide. */
function editorialColumns(context: Context, job: BackdropJob): void {
  const H = job.height;
  const margin = 72;
  const cols = 6;
  const gutter = 24;
  const colW = (WIDTH - 2 * margin - gutter * (cols - 1)) / cols;
  context.strokeStyle = job.palette.soft;
  context.lineWidth = 2;
  context.beginPath();

  for (let slide = Math.floor(job.from / WIDTH); slide * WIDTH < job.to; slide++) {
    const left = slide * WIDTH + margin;
    const right = (slide + 1) * WIDTH - margin;

    for (let c = 0; c < cols; c++) {
      const x1 = left + c * (colW + gutter);
      const x2 = x1 + colW;
      context.moveTo(x1, margin);
      context.lineTo(x1, H - margin);
      context.moveTo(x2, margin);
      context.lineTo(x2, H - margin);
    }

    context.moveTo(left, margin);
    context.lineTo(right, margin);
    context.moveTo(left, H - margin);
    context.lineTo(right, H - margin);
  }

  context.stroke();
}

/** Parallel fine silk wave hairlines drifting continuously across slides. */
function flowLines(context: Context, job: BackdropJob): void {
  const H = job.height;
  const drift = wander(job.seed + 19, [
    [2200, H * 0.08],
    [1180, H * 0.035],
  ]);
  const count = 14;
  context.strokeStyle = job.palette.soft;
  context.lineWidth = 2.5;
  context.beginPath();

  for (let i = 0; i < count; i++) {
    const base = H * (0.08 + (i / (count - 1)) * 0.84);
    const shift = i * 65;

    for (let x = job.from - 20; x <= job.to + 20; x += 24) {
      const y = base + drift(x + shift);

      if (x === job.from - 20) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }
  }

  context.stroke();
}

/** Architectural repeating rounded-arch tile frieze in soft tone. */
function archTiles(context: Context, job: BackdropJob): void {
  const w = 216;
  const h = 270;
  const r = w / 2;
  context.strokeStyle = job.palette.soft;
  context.lineWidth = 3;
  context.beginPath();

  for (let row = 0; row * h < job.height + h; row++) {
    const offset = row % 2 ? r : 0;

    for (let x = Math.floor((job.from - offset) / w) * w + offset; x < job.to + w; x += w) {
      const y = row * h;
      context.moveTo(x, y + h);
      context.lineTo(x, y + r);
      context.arc(x + r, y + r, r, Math.PI, 0);
      context.lineTo(x + w, y + h);
    }
  }

  context.stroke();
}

/** Very large circles that lie across the folds. */
function circles(context: Context, job: BackdropJob): void {
  const next = random(job.seed * 3 + 17);

  for (let i = -1; i * 780 < job.width + 780; i++) {
    const radius = job.height * (0.17 + next() * 0.2);
    const [x, y] = [i * 780 + next() * 360, job.height * (0.12 + next() * 0.76)];
    const isRing = next() < 0.35;
    context.beginPath();
    context.arc(x, y, radius, 0, TAU);
    context.fillStyle = i % 3 === 0 ? job.palette.accent : job.palette.soft;
    context.strokeStyle = context.fillStyle;
    context.lineWidth = 5;
    context[isRing ? "stroke" : "fill"]();
  }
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
    case "flecks":
      flecks(context, job);
      break;
    case "fibres":
      fibres(context, job);
      break;
    case "linen":
      linen(context, job);
      break;
    case "crumple":
      crumple(context, job);
      break;
    case "torn":
      torn(context, job);
      break;
    case "wash":
      wash(context, job);
      break;
    case "columns":
      editorialColumns(context, job);
      break;
    case "flow":
      flowLines(context, job);
      break;
    case "arches":
      archTiles(context, job);
      break;
    case "graph":
      context.globalAlpha = 0.6;
      lines(context, job, 27, true);
      context.globalAlpha = 1;
      lines(context, job, 135, true, 4);
      break;
    case "notebook":
      lines(context, job, 67.5, false);
      context.strokeStyle = palette.accent;
      context.lineWidth = 3;
      context.beginPath();

      for (let x = Math.floor(from / WIDTH) * WIDTH + 130; x < to; x += WIDTH) {
        context.moveTo(x, 0);
        context.lineTo(x, H);
        context.moveTo(x + 10, 0);
        context.lineTo(x + 10, H);
      }

      context.stroke();
      break;
    case "crosses":
      context.strokeStyle = palette.ink;
      context.globalAlpha = 0.45;
      context.lineWidth = 3;
      context.beginPath();

      for (let x = Math.floor(from / 135) * 135 + 67.5; x < to + 20; x += 135) {
        for (let y = (H / 2) % 135; y < H; y += 135) {
          context.moveTo(x - 13, y);
          context.lineTo(x + 13, y);
          context.moveTo(x, y - 13);
          context.lineTo(x, y + 13);
        }
      }

      context.stroke();
      context.globalAlpha = 1;
      break;
    case "pinstripe":
      for (let x = Math.floor(from / 36) * 36 + 16.5; x < to; x += 36) {
        context.fillRect(x, 0, 3, H);
      }

      break;
    case "contours":
      contours(context, job);
      break;
    case "halftone": {
      const size = wander(job.seed + 5, [
        [2600, 0.12],
        [1500, 0.07],
      ]);
      context.beginPath();

      for (let column = Math.floor(from / 27) - 1; column * 27 < to + 27; column++) {
        for (let y = column % 2 ? 0 : 27; y < H + 27; y += 54) {
          const x = column * 27;
          const radius = 25 * ((y / H - 0.42 + size(x)) * 1.5);

          if (radius > 1.5) {
            context.moveTo(x + radius, y);
            context.arc(x, y, Math.min(radius, 40), 0, TAU);
          }
        }
      }

      context.fill();
      break;
    }
    case "terrazzo":
      terrazzo(context, job);
      break;
    case "gingham":
      context.globalAlpha = 0.5;

      for (let x = Math.floor(from / 108) * 108; x < to; x += 108) {
        context.fillRect(x, 0, 54, H);
      }

      for (let y = ((H / 2) % 108) - 108; y < H; y += 108) {
        context.fillRect(from, y, to - from, 54);
      }

      context.globalAlpha = 1;
      break;
    case "diagonal":
      context.beginPath();

      for (let x = Math.floor((from - H) / 120) * 120; x < to; x += 120) {
        context.moveTo(x, H);
        context.lineTo(x + H, 0);
        context.lineTo(x + H + 60, 0);
        context.lineTo(x + 60, H);
        context.closePath();
      }

      context.fill();
      break;
    case "blocks":
      blocks(context, job);
      break;
    case "circles":
      circles(context, job);
      break;
    case "split":
      context.fillRect(from, H / 2, to - from, H / 2);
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
