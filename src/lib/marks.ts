import { sprockets } from "./frames";
import { brush, pen, tornEdge, type Point } from "./ink";
import { random } from "./random";
import type { MarkKind } from "./types";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;

interface Mark {
  name: string;
  /** Width and height of a new one. */
  size: [number, number];
  draw: (context: Context, w: number, h: number) => void;
}

/** A filled shape in a square of 100 x 100 that is stretched to the box. */
const solid = (path: string) => (context: Context, w: number, h: number) => {
  const shape = new Path2D();
  shape.addPath(new Path2D(path), new DOMMatrix().scale(w / 100, h / 100));
  context.fill(shape);
};

function tape(context: Context, w: number, h: number): void {
  const next = random(Math.round(w + h));
  const teeth = 11;
  const tooth = Math.min(w * 0.12, h * 0.08);
  const jitter = Math.min(w * 0.04, h * 0.025);
  context.save();
  context.globalAlpha *= 0.8;
  context.beginPath();

  for (let i = 0; i <= teeth; i++) {
    context.lineTo((i % 2 ? 0 : tooth) + next() * jitter, (i / teeth) * h);
  }

  for (let i = teeth; i >= 0; i--) {
    context.lineTo(w - (i % 2 ? 0 : tooth) - next() * jitter, (i / teeth) * h);
  }

  context.closePath();
  context.fill();
  context.clip();

  // Subtle paper sheen and fine diagonal grain like real washi tape.
  context.fillStyle = "rgb(255 255 255 / 0.14)";
  context.fillRect(0, 0, w, h * 0.16);
  context.strokeStyle = "rgb(255 255 255 / 0.18)";
  context.lineWidth = Math.max(1, h * 0.03);
  context.beginPath();

  for (let x = -h; x < w + h; x += h * 0.28) {
    context.moveTo(x, h);
    context.lineTo(x + h * 0.45, 0);
  }

  context.stroke();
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
  const next = random(7);
  const total = 96;
  const unit = w / total;
  const short = h * 0.84;

  // Classic left, center, and right guard bars extend slightly deeper.
  const guards = new Set([0, 2, 46, 48, 92, 94]);

  for (const col of guards) {
    context.fillRect(col * unit, 0, unit * 1.1, h);
  }

  for (let x = 4; x < 91;) {
    if (x >= 44 && x <= 50) {
      x = 51;
      continue;
    }

    const bar = Math.min(x < 44 ? 44 - x : 91 - x, 1 + Math.floor(next() * 3));
    context.fillRect(x * unit, 0, bar * unit, short);
    x += bar + 1 + Math.floor(next() * 2);
  }
}

function filmstrip(context: Context, w: number, h: number): void {
  const holes = context.fillStyle;
  context.save();
  context.beginPath();
  context.rect(0, 0, w, h);
  context.clip();
  context.fillStyle = "#1c1816";
  context.fillRect(0, 0, w, h);
  context.fillStyle = holes;
  // Exact divisors of 1080 keep adjacent strips aligned while clamping pitch so sprockets stay inside short strips.
  const basePitch = h > 600 ? 120 : 60;
  const pitch = Math.min(basePitch, Math.max(8, h * 0.14));
  sprockets(context, 0, h * 0.068, w, pitch);
  sprockets(context, 0, h * 0.932, w, pitch);
  context.restore();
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

const TAU = Math.PI * 2;

/** Points around a middle, for shapes that repeat in a circle. */
const around = (count: number, at: (i: number, angle: number) => number, start = -TAU / 4) =>
  Array.from({ length: count }, (_, i): Point => {
    const angle = start + (i / count) * TAU;
    const radius = at(i, angle);

    return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius];
  });

const closed = (points: Point[]) => `M${points.map((point) => point.join(" ")).join("L")}Z`;

/** Runs a drawing in a square of 100 x 100 with its middle at 0, 0. */
const centered =
  (draw: (context: Context) => void) =>
  (context: Context, w: number, h: number): void => {
    context.save();
    context.translate(w / 2, h / 2);
    context.scale(w / 100, h / 100);
    draw(context);
    context.restore();
  };

/** Clean 5-petal botanical outline drawn as soft rounded loops around an open middle. */
const blossom = (petals: number): Point[][] => [
  Array.from({ length: 12 }, (_, i): Point => {
    const angle = (i / 11) * TAU;

    return [50 + Math.cos(angle) * 11, 50 + Math.sin(angle) * 11];
  }),
  ...Array.from({ length: petals }, (_, p): Point[] => {
    const base = (p / petals) * TAU - TAU / 4;
    const spread = (0.38 / petals) * TAU;

    return [
      [50 + Math.cos(base - spread * 0.65) * 13, 50 + Math.sin(base - spread * 0.65) * 13],
      [50 + Math.cos(base - spread) * 34, 50 + Math.sin(base - spread) * 34],
      [50 + Math.cos(base) * 45, 50 + Math.sin(base) * 45],
      [50 + Math.cos(base + spread) * 34, 50 + Math.sin(base + spread) * 34],
      [50 + Math.cos(base + spread * 0.65) * 13, 50 + Math.sin(base + spread * 0.65) * 13],
    ];
  }),
];

function highlighter(context: Context, w: number, h: number): void {
  const next = random(9);
  context.save();
  context.globalAlpha *= 0.45;
  context.beginPath();

  for (let i = 0; i <= 24; i++) {
    context.lineTo((i / 24) * w, h * (0.1 + 0.04 * Math.sin(i / 4) + next() * 0.015));
  }

  context.lineTo(w * 0.99, h * 0.5);

  for (let i = 24; i >= 0; i--) {
    context.lineTo((i / 24) * w * 0.99, h * (0.9 + 0.04 * Math.sin(i / 5 + 1) + next() * 0.015));
  }

  context.lineTo(w * 0.01, h * 0.48);
  context.closePath();
  context.fill();
  context.restore();
}

function shadowed(context: Context, h: number, draw: () => void): void {
  const { a, b } = context.getTransform();
  const scale = Math.hypot(a, b);
  context.save();
  // Shadows do not follow the scale of the canvas.
  context.shadowColor = "rgb(0 0 0 / 0.2)";
  context.shadowBlur = h * 0.045 * scale;
  context.shadowOffsetY = h * 0.016 * scale;
  draw();
  context.restore();
}

function note(context: Context, w: number, h: number): void {
  const fold = Math.min(w, h) * 0.18;
  shadowed(context, h, () => {
    context.beginPath();
    context.moveTo(0, 0);
    context.lineTo(w, 0);
    context.lineTo(w, h - fold);
    context.lineTo(w - fold, h);
    context.lineTo(0, h);
    context.closePath();
    context.fill();
  });
  context.save();
  context.fillStyle = "rgb(58 10 24 / 0.08)";
  context.fillRect(0, 0, w, h * 0.16);
  // Crisp archival ruled lines that stay visible on both cream paper and dark fills.
  context.strokeStyle = "rgb(58 10 24 / 0.24)";
  context.lineWidth = Math.max(1.5, Math.min(w, h) * 0.012);
  context.beginPath();

  for (const row of [0.34, 0.5, 0.66]) {
    context.moveTo(w * 0.12, h * row);
    context.lineTo(w * 0.88, h * row);
  }

  context.stroke();
  context.fillStyle = "rgb(58 10 24 / 0.2)";
  context.beginPath();
  context.moveTo(w, h - fold);
  context.lineTo(w - fold * 0.94, h - fold * 0.92);
  context.lineTo(w - fold, h);
  context.closePath();
  context.fill();
  context.restore();
}

function scrap(context: Context, w: number, h: number): void {
  const depth = Math.min(w, h) * 0.055;
  const color = context.fillStyle;
  // The white inside of the paper shows where it is torn.
  context.save();
  context.fillStyle = "#ffffff";
  shadowed(context, h, () => {
    tornEdge(context, w, h, 4, depth);
    context.fill();
  });
  context.fillStyle = color;
  context.translate(depth * 0.55, depth * 0.45);
  tornEdge(context, w - depth * 1.1, h - depth * 1.3, 8, depth);
  context.fill();
  context.restore();
}

function tag(context: Context, w: number, h: number): void {
  const short = Math.min(w, h);
  const cut = Math.min(h * 0.3, w * 0.28);
  const r = Math.min(w * 0.12, h * 0.05);
  shadowed(context, h, () => {
    context.beginPath();
    context.moveTo(cut, 0);
    context.lineTo(w - r, 0);
    context.quadraticCurveTo(w, 0, w, r);
    context.lineTo(w, h - r);
    context.quadraticCurveTo(w, h, w - r, h);
    context.lineTo(cut, h);
    context.lineTo(0, h - cut);
    context.lineTo(0, cut);
    context.closePath();
    context.moveTo(cut * 0.95, h / 2);
    context.arc(cut * 0.72, h / 2, cut * 0.23, 0, TAU, true);
    context.fill();
  });
  // Crisp eyelet ring and delicate inset border (only when box has room).
  context.save();
  context.beginPath();
  context.rect(0, 0, w, h);
  context.clip();

  if (short >= 16) {
    context.strokeStyle = "rgb(58 10 24 / 0.45)";
    context.lineWidth = Math.max(1.2, short * 0.022);
    context.beginPath();
    context.arc(cut * 0.72, h / 2, cut * 0.33, 0, TAU);
    context.stroke();
  }

  const inset = short * 0.11;
  const innerW = w - cut * 1.2 - inset;

  if (innerW > inset && h > inset * 2.5) {
    context.strokeStyle = "rgb(58 10 24 / 0.28)";
    context.lineWidth = Math.max(1.2, short * 0.015);
    context.beginPath();
    context.roundRect(cut * 1.2, inset, innerW, h - inset * 2, r * 0.6);
    context.stroke();
  }

  context.restore();
}

function ticket(context: Context, w: number, h: number): void {
  const short = Math.min(w, h);
  const bite = Math.min(h * 0.13, w * 0.095);
  const sideBite = Math.min(h * 0.18, w * 0.12);
  const tear = w * 0.73;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(tear - bite, 0);
  context.arc(tear, 0, bite, Math.PI, 0, true);
  context.lineTo(w, 0);
  context.lineTo(w, h * 0.5 - sideBite);
  context.arc(w, h * 0.5, sideBite, -Math.PI / 2, Math.PI / 2, true);
  context.lineTo(w, h);
  context.lineTo(tear + bite, h);
  context.arc(tear, h, bite, 0, Math.PI, true);
  context.lineTo(0, h);
  context.lineTo(0, h * 0.5 + sideBite);
  context.arc(0, h * 0.5, sideBite, Math.PI / 2, -Math.PI / 2, true);
  context.closePath();

  const holeR = Math.min(short * 0.025, Math.max(1, short * 0.018));
  const holeStep = Math.max(holeR * 4.2, h * 0.095);

  if (h >= 24) {
    for (let y = bite * 1.6; y < h - bite * 1.4; y += holeStep) {
      context.moveTo(tear + holeR, y);
      context.arc(tear, y, holeR, 0, TAU, true);
    }
  }

  context.fill();

  // Crisp inset vintage ticket hairline.
  const pad = short * 0.12;
  const innerX = Math.max(sideBite + pad * 0.5, pad * 1.4);
  const innerW = tear - bite - innerX - pad * 0.4;

  if (innerW > pad && h > pad * 2.5) {
    context.save();
    context.strokeStyle = "rgb(58 10 24 / 0.36)";
    context.lineWidth = Math.max(1.4, short * 0.018);
    context.strokeRect(innerX, pad, innerW, h - pad * 2);
    context.restore();
  }
}

const paperclip = centered((context) => {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.scale(1, 1 / 2.6);
  context.moveTo(-20, 58);
  context.lineTo(-20, -60);
  context.arc(8, -60, 28, Math.PI, 0);
  context.lineTo(36, 82);
  context.arc(-2, 82, 38, 0, Math.PI);
  context.lineTo(-40, -82);
  context.arc(-2, -82, 38, Math.PI, Math.PI * 1.65);
  context.lineWidth = 6.5;
  context.stroke();
  context.restore();
});

/** The round stamp of a post office, with the waves that go over the postage stamp. */
function postmark(context: Context, w: number, full: number): void {
  const h = Math.min(full, w * 0.48);
  const r = h / 2;
  context.save();
  context.translate(0, (full - h) / 2);
  context.lineWidth = h * 0.022;
  context.lineCap = "round";
  context.beginPath();
  context.arc(r, r, r * 0.94, 0, TAU);
  context.moveTo(r + r * 0.62, r);
  context.arc(r, r, r * 0.62, 0, TAU);
  context.stroke();

  for (let i = 0; i < 4; i++) {
    context.beginPath();

    for (let x = r * 2.08; x <= w; x += h * 0.02) {
      context.lineTo(x, h * (0.29 + i * 0.14) + Math.sin((x / h) * 12) * h * 0.026);
    }

    context.stroke();
  }

  context.beginPath();

  for (let i = 0; i < 24; i++) {
    const angle = (i / 24) * TAU;
    context.moveTo(r + Math.cos(angle) * r * 0.72, r + Math.sin(angle) * r * 0.72);
    context.lineTo(r + Math.cos(angle) * r * 0.85, r + Math.sin(angle) * r * 0.85);
  }

  context.moveTo(r * 0.64, r * 0.86);
  context.lineTo(r * 1.36, r * 0.86);
  context.moveTo(r * 0.54, r);
  context.lineTo(r * 1.46, r);
  context.moveTo(r * 0.64, r * 1.14);
  context.lineTo(r * 1.36, r * 1.14);
  context.stroke();
  context.restore();
}

/** Perforated postage-stamp frame outline for dates, initials, or photos. */
function stampFrame(context: Context, w: number, h: number): void {
  const pitch = Math.min(w, h) * 0.1;
  const across = Math.max(4, Math.round(w / pitch));
  const down = Math.max(4, Math.round(h / pitch));
  const radius = pitch * 0.28;
  const inset = pitch * 0.68;

  context.save();
  context.beginPath();
  context.moveTo(0, 0);

  for (let i = 1; i < across; i++) {
    context.arc((i * w) / across, 0, radius, Math.PI, 0, true);
  }

  context.lineTo(w, 0);

  for (let i = 1; i < down; i++) {
    context.arc(w, (i * h) / down, radius, -Math.PI / 2, Math.PI / 2, true);
  }

  context.lineTo(w, h);

  for (let i = across - 1; i > 0; i--) {
    context.arc((i * w) / across, h, radius, 0, Math.PI, true);
  }

  context.lineTo(0, h);

  for (let i = down - 1; i > 0; i--) {
    context.arc(0, (i * h) / down, radius, Math.PI / 2, -Math.PI / 2, true);
  }

  context.closePath();
  // Punch the center window out so it stays an airy border frame.
  context.moveTo(inset, inset);
  context.lineTo(inset, h - inset);
  context.lineTo(w - inset, h - inset);
  context.lineTo(w - inset, inset);
  context.closePath();
  context.fill("evenodd");

  // Crisp archival inner hairline around the stamp aperture.
  context.strokeStyle = "rgb(58 10 24 / 0.28)";
  context.lineWidth = Math.max(1.2, Math.min(w, h) * 0.012);
  context.strokeRect(inset, inset, w - inset * 2, h - inset * 2);
  context.restore();
}

/** Classic 35mm archival cardboard slide mount with notched aperture and print register marks. */
function slideMount(context: Context, w: number, h: number): void {
  const short = Math.min(w, h);
  const r = short * 0.06;
  const padX = w * 0.16;
  const padY = h * 0.22;
  const winR = short * 0.028;

  context.save();
  shadowed(context, h, () => {
    context.beginPath();
    context.roundRect(0, 0, w, h, r);
    // Punch the recessed 35mm aperture out counter-clockwise via evenodd.
    context.roundRect(padX, padY, w - padX * 2, h - padY * 2, winR);
    context.fill("evenodd");
  });

  // Crisp bevel hairline around the window and top archival index line.
  context.strokeStyle = "rgb(58 10 24 / 0.34)";
  context.lineWidth = Math.max(1.2, short * 0.014);
  context.beginPath();
  context.roundRect(padX, padY, w - padX * 2, h - padY * 2, winR);
  context.moveTo(padX, padY * 0.52);
  context.lineTo(padX + (w - padX * 2) * 0.42, padY * 0.52);
  context.stroke();

  // Small registration dot in bottom-right corner (clamped inside margin).
  if (short >= 20) {
    context.fillStyle = "rgb(58 10 24 / 0.35)";
    context.beginPath();
    context.arc(w - padX, h - padY * 0.48, Math.min(padY * 0.28, short * 0.022), 0, TAU);
    context.fill();
  }

  context.restore();
}

/** Sleek 12-ray Swiss radial sunburst with clean open core. */
const sunburst = centered((context) => {
  context.lineCap = "round";

  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    const outer = i % 2 === 0 ? 47 : 37;
    context.lineWidth = i % 2 === 0 ? 3.2 : 2.1;
    context.beginPath();
    context.moveTo(Math.cos(angle) * 14, Math.sin(angle) * 14);
    context.lineTo(Math.cos(angle) * outer, Math.sin(angle) * outer);
    context.stroke();
  }

  context.lineWidth = 2.4;
  context.beginPath();
  context.arc(0, 0, 8, 0, TAU);
  context.stroke();
});

/** Bauhaus twin-arc hourglass geometric emblem. */
const hourglass = centered((context) => {
  context.beginPath();
  context.moveTo(-36, -44);
  context.lineTo(36, -44);
  context.quadraticCurveTo(36, -4, 0, 0);
  context.quadraticCurveTo(-36, -4, -36, -44);
  context.closePath();

  context.moveTo(-36, 44);
  context.lineTo(36, 44);
  context.quadraticCurveTo(36, 4, 0, 0);
  context.quadraticCurveTo(-36, 4, -36, 44);
  context.closePath();
  context.fill();
});

/** Refined double-ring botanical seal emblem with central four-point sparkle. */
const seal = centered((context) => {
  context.lineWidth = 2.4;
  context.beginPath();
  context.arc(0, 0, 46, 0, TAU);
  context.moveTo(39, 0);
  context.arc(0, 0, 39, 0, TAU);
  context.stroke();

  context.setLineDash([2.5, 4.5]);
  context.lineWidth = 1.6;
  context.beginPath();
  context.arc(0, 0, 31, 0, TAU);
  context.stroke();
  context.setLineDash([]);

  context.beginPath();
  context.moveTo(0, -18);
  context.bezierCurveTo(2, -4, 4, -2, 18, 0);
  context.bezierCurveTo(4, 2, 2, 4, 0, 18);
  context.bezierCurveTo(-2, 4, -4, 2, -18, 0);
  context.bezierCurveTo(-4, -2, -2, -4, 0, -18);
  context.closePath();
  context.fill();
});

const globe = centered((context) => {
  context.lineWidth = 2.2;
  context.beginPath();

  for (const width of [46, 31, 15]) {
    context.moveTo(width, 0);
    context.ellipse(0, 0, width, 46, 0, 0, TAU);
  }

  context.moveTo(0, -46);
  context.lineTo(0, 46);

  for (const y of [-30, -15, 0, 15, 30]) {
    const x = Math.sqrt(46 ** 2 - y ** 2);
    context.moveTo(-x, y);
    context.lineTo(x, y);
  }

  context.stroke();
});

const target = centered((context) => {
  context.lineWidth = 3.2;
  context.beginPath();

  for (const radius of [46, 33, 20, 7]) {
    context.moveTo(radius, 0);
    context.arc(0, 0, radius, 0, TAU);
  }

  context.stroke();
});

const viewfinder = (context: Context, w: number, h: number): void => {
  const arm = Math.min(w, h) * 0.22;
  const line = Math.max(2, Math.min(w, h) * 0.025);
  context.save();
  context.lineWidth = line;
  context.lineCap = "square";
  context.beginPath();
  // Four crisp camera corner brackets.
  context.moveTo(line / 2, arm);
  context.lineTo(line / 2, line / 2);
  context.lineTo(arm, line / 2);

  context.moveTo(w - arm, line / 2);
  context.lineTo(w - line / 2, line / 2);
  context.lineTo(w - line / 2, arm);

  context.moveTo(w - line / 2, h - arm);
  context.lineTo(w - line / 2, h - line / 2);
  context.lineTo(w - arm, h - line / 2);

  context.moveTo(arm, h - line / 2);
  context.lineTo(line / 2, h - line / 2);
  context.lineTo(line / 2, h - arm);
  context.stroke();
  context.restore();
};

const crosshair = centered((context) => {
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.beginPath();
  context.arc(0, 0, 26, 0, TAU);
  context.moveTo(-46, 0);
  context.lineTo(46, 0);
  context.moveTo(0, -46);
  context.lineTo(0, 46);
  context.stroke();
  context.beginPath();
  context.arc(0, 0, 4, 0, TAU);
  context.fill();
});

function pointer(context: Context, w: number, h: number): void {
  const short = Math.min(w, h);
  const line = Math.max(1.5, Math.min(short * 0.1, h * 0.065));
  const head = Math.min(w * 0.35, h * 0.42);
  const mid = h / 2;
  context.save();
  context.lineWidth = line;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  context.moveTo(line, mid);
  context.lineTo(Math.max(line, w - line * 1.4), mid);
  context.moveTo(Math.max(line, w - head), Math.max(line, mid - head * 0.72));
  context.lineTo(w - line, mid);
  context.lineTo(Math.max(line, w - head), Math.min(h - line, mid + head * 0.72));
  context.stroke();
  context.restore();
}

function dotted(context: Context, w: number, h: number): void {
  const r = Math.max(1.5, Math.min(h * 0.42, w * 0.12));
  const span = Math.max(0, w - 2 * r);
  const step = Math.max(r * 4.2, w / 16);
  const count = span <= 0 ? 1 : Math.max(2, Math.floor(span / step) + 1);
  context.beginPath();

  for (let i = 0; i < count; i++) {
    const x = count === 1 ? w / 2 : r + (i * span) / (count - 1);
    context.moveTo(x + r, h / 2);
    context.arc(x, h / 2, r, 0, TAU);
  }

  context.fill();
}

function checker(context: Context, w: number, h: number): void {
  const rows = 2;
  const size = h / rows;
  const columns = Math.max(2, Math.round(w / size));
  context.beginPath();

  for (let column = 0; column < columns; column++) {
    for (let row = column % 2; row < rows; row += 2) {
      context.rect((column * w) / columns, row * size, w / columns, size);
    }
  }

  context.fill();
}

export const MARKS: Record<MarkKind, Mark> = {
  /* With a pen */
  circle: {
    name: "Circle",
    size: [460, 290],
    draw: pen(3, [
      [
        [68, 12],
        [42, 6],
        [16, 18],
        [4, 46],
        [14, 76],
        [44, 92],
        [78, 86],
        [95, 58],
        [89, 26],
        [64, 9],
        [38, 10],
        [18, 22],
      ],
    ]),
  },
  underline: {
    name: "Underline",
    size: [460, 56],
    draw: pen(24, [
      [
        [3, 58],
        [34, 44],
        [68, 40],
        [97, 46],
      ],
    ]),
  },
  doubleUnderline: {
    name: "Double underline",
    size: [460, 76],
    draw: pen(17, [
      [
        [3, 34],
        [36, 24],
        [70, 22],
        [97, 28],
      ],
      [
        [10, 76],
        [44, 64],
        [76, 60],
        [94, 66],
      ],
    ]),
  },
  squiggle: {
    name: "Wave",
    size: [460, 64],
    draw: pen(21, [
      Array.from({ length: 13 }, (_, i): Point => [
        4 + i * 7.6,
        50 + Math.sin((i / 12) * Math.PI * 5) * 26,
      ]),
    ]),
  },
  arrow: {
    name: "Arrow",
    size: [260, 180],
    draw: pen(4.2, [
      [
        [8, 14],
        [18, 46],
        [42, 70],
        [72, 76],
        [92, 68],
      ],
      [
        [76, 50],
        [86, 60],
        [94, 68],
        [94, 68],
        [83, 79],
        [75, 92],
      ],
    ]),
  },
  loop: {
    name: "Loop arrow",
    size: [330, 190],
    draw: pen(4.1, [
      [
        [6, 74],
        [24, 80],
        [44, 68],
        [54, 40],
        [46, 15],
        [34, 16],
        [31, 40],
        [43, 63],
        [65, 68],
        [93, 49],
      ],
      [
        [77, 43],
        [86, 45],
        [95, 48],
        [95, 48],
        [90, 61],
        [86, 74],
      ],
    ]),
  },
  rays: {
    name: "Rays",
    size: [170, 140],
    draw: pen(6.2, [
      [
        [14, 58],
        [23, 74],
        [32, 90],
      ],
      [
        [46, 10],
        [49, 42],
        [51, 74],
      ],
      [
        [88, 34],
        [78, 56],
        [67, 78],
      ],
    ]),
  },
  heart: {
    name: "Heart",
    size: [190, 175],
    draw: pen(5.4, [
      [
        [50, 30],
        [39, 13],
        [21, 11],
        [10, 26],
        [14, 48],
        [31, 70],
        [50, 90],
        [50, 90],
        [69, 70],
        [86, 48],
        [90, 26],
        [79, 11],
        [61, 13],
        [50, 30],
      ],
    ]),
  },
  star: {
    name: "Star",
    size: [180, 180],
    draw: pen(5.2, [
      [
        [50, 8],
        [61, 37],
        [92, 39],
        [67, 58],
        [76, 89],
        [50, 71],
        [24, 89],
        [33, 58],
        [8, 39],
        [39, 37],
        [50, 8],
      ],
    ]),
  },
  flower: { name: "Blossom", size: [210, 210], draw: pen(4.2, blossom(5)) },
  sprig: {
    name: "Leaf sprig",
    size: [190, 260],
    draw: pen(3.8, [
      // Graceful curved stem.
      [
        [36, 94],
        [44, 68],
        [54, 40],
        [66, 12],
      ],
      // Left leaves.
      [
        [44, 68],
        [24, 58],
        [14, 42],
        [28, 46],
        [44, 68],
      ],
      [
        [53, 44],
        [34, 34],
        [26, 18],
        [40, 24],
        [53, 44],
      ],
      // Right leaves.
      [
        [48, 56],
        [68, 52],
        [84, 40],
        [68, 40],
        [48, 56],
      ],
      [
        [58, 32],
        [76, 28],
        [88, 16],
        [73, 18],
        [58, 32],
      ],
    ]),
  },
  sun: {
    name: "Sun",
    size: [210, 210],
    draw: pen(4.2, [
      Array.from({ length: 17 }, (_, i): Point => {
        const angle = (i / 16) * TAU;

        return [50 + Math.cos(angle) * 20, 50 + Math.sin(angle) * 20];
      }),
      ...Array.from({ length: 12 }, (_, i): Point[] => {
        const angle = (i / 12) * TAU - TAU / 4;
        const outer = i % 2 === 0 ? 45 : 37;

        return [
          [50 + Math.cos(angle) * 29, 50 + Math.sin(angle) * 29],
          [50 + Math.cos(angle) * outer, 50 + Math.sin(angle) * outer],
        ];
      }),
    ]),
  },
  bow: {
    name: "Ribbon bow",
    size: [250, 180],
    draw: pen(4, [
      // Left loop.
      [
        [46, 44],
        [28, 22],
        [10, 22],
        [8, 44],
        [22, 58],
        [46, 48],
      ],
      // Right loop.
      [
        [54, 44],
        [72, 22],
        [90, 22],
        [92, 44],
        [78, 58],
        [54, 48],
      ],
      // Center knot.
      [
        [46, 40],
        [54, 40],
        [54, 52],
        [46, 52],
        [46, 40],
      ],
      // Flowing tails.
      [
        [46, 52],
        [38, 72],
        [24, 90],
      ],
      [
        [54, 52],
        [62, 72],
        [76, 90],
      ],
    ]),
  },
  quotes: {
    name: "Editorial quotes",
    size: [180, 140],
    draw: solid(
      "M34 14C17 24 8 40 8 60C8 76 18 86 30 86C40 86 48 79 48 69C48 59 41 52 32 52C28 52 25 53 23 55C24 41 31 30 43 22L34 14ZM80 14C63 24 54 40 54 60C54 76 64 86 76 86C86 86 94 79 94 69C94 59 87 52 78 52C74 52 71 53 69 55C70 41 77 30 89 22L80 14Z",
    ),
  },
  bracket: {
    name: "Bracket",
    size: [80, 320],
    draw: (context, w, h) => {
      const line = Math.max(1.5, Math.min(w * 0.055, h * 0.08));
      const curve = Math.min(h * 0.14, (h - 2 * line) / 2);
      context.save();
      context.lineWidth = line;
      context.lineCap = "round";
      context.lineJoin = "round";
      context.beginPath();
      context.moveTo(w - line, line);
      context.quadraticCurveTo(w * 0.25, line, w * 0.25, line + curve);
      context.lineTo(w * 0.25, h - line - curve);
      context.quadraticCurveTo(w * 0.25, h - line, w - line, h - line);
      context.stroke();
      context.restore();
    },
  },
  asterisk: {
    name: "Asterisk",
    size: [150, 150],
    draw: pen(8.5, [
      [
        [50, 8],
        [50, 50],
        [50, 92],
      ],
      [
        [14, 29],
        [50, 50],
        [86, 71],
      ],
      [
        [86, 29],
        [50, 50],
        [14, 71],
      ],
    ]),
  },
  cross: {
    name: "Cross",
    size: [130, 130],
    draw: pen(8.5, [
      [
        [12, 12],
        [50, 50],
        [88, 88],
      ],
      [
        [88, 12],
        [50, 50],
        [12, 88],
      ],
    ]),
  },
  check: {
    name: "Tick",
    size: [160, 130],
    draw: pen(8.5, [
      [
        [8, 56],
        [24, 72],
        [36, 88],
        [36, 88],
        [60, 44],
        [92, 10],
      ],
    ]),
  },
  brush: { name: "Brush stroke", size: [640, 140], draw: brush },
  highlighter: { name: "Highlighter", size: [560, 80], draw: highlighter },

  /* Legacy pen marks kept for compatibility with earlier saved projects */
  scribble: {
    name: "Scribble",
    size: [380, 190],
    draw: pen(4.6, [
      [
        [4, 62],
        [22, 10],
        [25, 14],
        [14, 82],
        [18, 86],
        [40, 9],
        [43, 13],
        [31, 89],
        [35, 92],
        [58, 8],
        [61, 12],
        [49, 90],
        [53, 92],
        [75, 11],
        [78, 15],
        [68, 86],
        [72, 88],
        [91, 20],
        [94, 25],
        [88, 72],
        [97, 60],
      ],
    ]),
  },
  smile: {
    name: "Smile",
    size: [180, 180],
    draw: pen(5.6, [
      [
        [60, 7],
        [32, 8],
        [9, 30],
        [6, 60],
        [26, 88],
        [58, 94],
        [88, 74],
        [95, 44],
        [80, 16],
        [50, 5],
      ],
      [
        [36, 32],
        [35, 39],
        [36, 46],
      ],
      [
        [63, 31],
        [64, 38],
        [63, 45],
      ],
      [
        [26, 58],
        [36, 72],
        [52, 77],
        [67, 71],
        [76, 56],
      ],
    ]),
  },
  spiral: {
    name: "Spiral",
    size: [190, 190],
    draw: pen(5, [
      Array.from({ length: 28 }, (_, i): Point => {
        const radius = 2 + i * 1.7;

        return [50 + Math.cos(i * 0.78) * radius, 50 + Math.sin(i * 0.78) * radius * 0.94];
      }),
    ]),
  },

  /* Shapes */
  sparkle: {
    name: "Sparkle",
    size: [170, 170],
    draw: solid(
      "M50 0C51.5 39 61 48.5 100 50 61 51.5 51.5 61 50 100 48.5 61 39 51.5 0 50 39 48.5 48.5 39 50 0Z",
    ),
  },
  twinkle: {
    name: "Compass star",
    size: [220, 220],
    draw: solid(closed(around(16, (i) => (i % 2 ? 10 : i % 4 ? 30 : 50)))),
  },
  burst: {
    name: "Starburst",
    size: [280, 280],
    draw: solid(closed(around(36, (i) => (i % 2 ? 36 : 50)))),
  },
  badge: {
    name: "Rosette",
    size: [280, 280],
    draw: solid(closed(around(180, (_, angle) => 45.5 + 4.2 * Math.cos(angle * 14)))),
  },
  petals: {
    name: "Camellia",
    size: [250, 250],
    draw: centered((context) => {
      context.beginPath();

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU - TAU / 4;
        const [x, y] = [Math.cos(angle) * 29, Math.sin(angle) * 29];
        context.moveTo(x + 18, y);
        context.arc(x, y, 18, 0, TAU);
      }

      context.moveTo(22, 0);
      context.arc(0, 0, 22, 0, TAU);
      context.moveTo(10, 0);
      context.arc(0, 0, 10, 0, TAU, true);
      context.fill();
    }),
  },
  clover: {
    name: "Clover",
    size: [230, 230],
    draw: solid(
      "M50 50C31 50 4 47 4 26 4 12 14 4 26 4 47 4 50 31 50 50 50 31 53 4 74 4 86 4 96 12 96 26 96 47 69 50 50 50 69 50 96 53 96 74 96 86 86 96 74 96 53 96 50 69 50 50 50 69 47 96 26 96 14 96 4 86 4 74 4 53 31 50 50 50Z",
    ),
  },
  crescent: {
    name: "Crescent",
    size: [210, 210],
    draw: solid("M64 6A45 45 0 1 0 94 74 36 36 0 1 1 64 6Z"),
  },
  diamond: {
    name: "Diamond",
    size: [180, 240],
    draw: solid("M50 2L96 50L50 98L4 50Z"),
  },
  viewfinder: {
    name: "Viewfinder",
    size: [460, 460],
    draw: viewfinder,
  },
  crosshair: {
    name: "Registration",
    size: [200, 200],
    draw: crosshair,
  },
  globe: { name: "Globe", size: [260, 260], draw: globe },
  target: { name: "Ripples", size: [300, 300], draw: target },
  pointer: { name: "Pointer", size: [360, 84], draw: pointer },
  dotted: { name: "Dotted line", size: [460, 22], draw: dotted },
  disc: {
    name: "Disc",
    size: [420, 420],
    draw: (context, w, h) => {
      context.beginPath();
      context.ellipse(w / 2, h / 2, w / 2, h / 2, 0, 0, TAU);
      context.fill();
    },
  },
  ring: {
    name: "Ring",
    size: [420, 420],
    draw: (context, w, h) => {
      const line = Math.min(w, h) * 0.022;
      context.beginPath();
      context.ellipse(w / 2, h / 2, (w - line) / 2, (h - line) / 2, 0, 0, TAU);
      context.lineWidth = line;
      context.stroke();
    },
  },
  half: { name: "Half circle", size: [420, 210], draw: solid("M0 100A50 100 0 0 1 100 100Z") },
  arch: {
    name: "Arch",
    size: [360, 520],
    draw: (context, w, h) => {
      const r = Math.min(w / 2, h);
      context.beginPath();
      context.moveTo(0, h);
      context.lineTo(0, r);
      context.ellipse(w / 2, r, w / 2, r, 0, Math.PI, 0);
      context.lineTo(w, h);
      context.closePath();
      context.fill();
    },
  },
  pill: {
    name: "Pill",
    size: [420, 130],
    draw: (context, w, h) => {
      context.beginPath();
      context.roundRect(0, 0, w, h, Math.min(w, h) / 2);
      context.fill();
    },
  },
  block: { name: "Block", size: [420, 420], draw: (context, w, h) => context.fillRect(0, 0, w, h) },
  line: { name: "Line", size: [420, 4], draw: (context, w, h) => context.fillRect(0, 0, w, h) },
  checker: { name: "Checks", size: [540, 90], draw: checker },
  hourglass: { name: "Hourglass", size: [180, 220], draw: hourglass },
  sunburst: { name: "Sunburst", size: [200, 200], draw: sunburst },

  /* Additional expressive pen marks */
  curvedArrow: {
    name: "Curved arrow",
    size: [240, 180],
    draw: pen(4.6, [
      [
        [10, 84],
        [34, 72],
        [62, 50],
        [86, 20],
      ],
      [
        [66, 22],
        [86, 20],
        [86, 20],
        [84, 42],
      ],
    ]),
  },
  swirl: {
    name: "Flourish",
    size: [300, 110],
    draw: pen(4.4, [
      [
        [8, 62],
        [24, 38],
        [44, 52],
        [52, 34],
        [42, 24],
        [34, 42],
        [50, 66],
        [72, 46],
        [92, 52],
      ],
    ]),
  },
  leaf: {
    name: "Botanical leaf",
    size: [200, 220],
    draw: pen(4.2, [
      // Graceful leaf silhouette.
      [
        [22, 84],
        [20, 50],
        [42, 20],
        [82, 14],
        [82, 14],
        [76, 52],
        [52, 76],
        [22, 84],
      ],
      // Central midrib & stem.
      [
        [12, 92],
        [32, 72],
        [54, 48],
        [74, 24],
      ],
      // Side veins.
      [
        [36, 64],
        [34, 44],
      ],
      [
        [50, 50],
        [68, 52],
      ],
    ]),
  },
  crown: {
    name: "Crown",
    size: [230, 160],
    draw: pen(4.8, [
      [
        [16, 76],
        [10, 32],
        [10, 32],
        [34, 54],
        [34, 54],
        [50, 20],
        [50, 20],
        [66, 54],
        [66, 54],
        [90, 32],
        [90, 32],
        [84, 76],
        [84, 76],
        [16, 76],
      ],
      [
        [18, 88],
        [50, 86],
        [82, 88],
      ],
    ]),
  },

  /* Paper and print */
  tape: { name: "Tape", size: [230, 66], draw: tape },
  scrap: { name: "Torn paper", size: [520, 380], draw: scrap },
  note: { name: "Note", size: [340, 340], draw: note },
  tag: { name: "Tag", size: [380, 190], draw: tag },
  ticket: { name: "Ticket", size: [520, 220], draw: ticket },
  paperclip: { name: "Paper clip", size: [60, 156], draw: paperclip },
  postmark: { name: "Postmark", size: [420, 200], draw: postmark },
  stampFrame: { name: "Postage frame", size: [360, 440], draw: stampFrame },
  polaroid: { name: "Slide mount", size: [360, 360], draw: slideMount },
  seal: { name: "Seal", size: [240, 240], draw: seal },
  barcode: { name: "Barcode", size: [600, 130], draw: barcode },
  filmstrip: { name: "Film strip", size: [2160, 440], draw: filmstrip },

  /* Only parts of a design */
  clip: { name: "Peg", size: [34, 92], draw: clip },
  string: { name: "String", size: [2160, 90], draw: string },
};

/** The ones that people add by hand. Balanced 4-column rows with zero orphans. */
export const DRAWINGS: { name: string; marks: MarkKind[] }[] = [
  {
    name: "With a pen",
    marks: [
      "circle",
      "underline",
      "doubleUnderline",
      "squiggle",
      "arrow",
      "curvedArrow",
      "loop",
      "swirl",
      "rays",
      "heart",
      "star",
      "crown",
      "flower",
      "sprig",
      "leaf",
      "sun",
      "bow",
      "asterisk",
      "brush",
      "highlighter",
    ],
  },
  {
    name: "Shapes & editorial",
    marks: [
      "sparkle",
      "twinkle",
      "sunburst",
      "burst",
      "badge",
      "diamond",
      "clover",
      "hourglass",
      "quotes",
      "crescent",
      "viewfinder",
      "crosshair",
      "globe",
      "target",
      "pointer",
      "dotted",
      "arch",
      "ring",
      "disc",
      "block",
    ],
  },
  {
    name: "Paper & print",
    marks: [
      "tape",
      "scrap",
      "note",
      "tag",
      "ticket",
      "polaroid",
      "stampFrame",
      "paperclip",
      "postmark",
      "seal",
      "barcode",
      "filmstrip",
    ],
  },
];
