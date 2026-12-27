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

/** Petals as one line that goes through the middle again and again. */
const daisy = (petals: number): Point[] =>
  Array.from({ length: petals * 5 + 1 }, (_, i): Point => {
    const petal = Math.floor(i / 5);
    const wobble = [0, 3, -2, 2, -3, 1][petal % 6]!;
    const angle = ((petal + [0.05, 0.2, 0.5, 0.8, 0.95][i % 5]!) / petals) * TAU - TAU / 4;
    const radius = [13, 38, 46 + wobble, 38, 13][i % 5]!;

    return [50 + Math.cos(angle) * radius, 50 + Math.sin(angle) * radius];
  });

function highlighter(context: Context, w: number, h: number): void {
  const next = random(9);
  context.save();
  context.globalAlpha *= 0.55;
  context.beginPath();

  for (let i = 0; i <= 24; i++) {
    context.lineTo((i / 24) * w, h * (0.07 + 0.05 * Math.sin(i / 4) + next() * 0.02));
  }

  context.lineTo(w * 0.985, h * 0.5);

  for (let i = 24; i >= 0; i--) {
    context.lineTo((i / 24) * w * 0.99, h * (0.93 + 0.05 * Math.sin(i / 5 + 1) + next() * 0.02));
  }

  context.lineTo(w * 0.012, h * 0.45);
  context.closePath();
  context.fill();
  context.restore();
}

function shadowed(context: Context, h: number, draw: () => void): void {
  const { a, b } = context.getTransform();
  const scale = Math.hypot(a, b);
  context.save();
  // Shadows do not follow the scale of the canvas.
  context.shadowColor = "rgb(0 0 0 / 0.22)";
  context.shadowBlur = h * 0.05 * scale;
  context.shadowOffsetY = h * 0.018 * scale;
  draw();
  context.restore();
}

function note(context: Context, w: number, h: number): void {
  const fold = Math.min(w, h) * 0.16;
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
  context.fillStyle = "rgb(0 0 0 / 0.05)";
  context.fillRect(0, 0, w, h * 0.17);
  context.fillStyle = "rgb(0 0 0 / 0.17)";
  context.beginPath();
  context.moveTo(w, h - fold);
  context.lineTo(w - fold * 0.92, h - fold * 0.86);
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
  const cut = Math.min(h * 0.32, w * 0.3);
  shadowed(context, h, () => {
    context.beginPath();
    context.moveTo(cut, 0);
    context.lineTo(w - h * 0.06, 0);
    context.quadraticCurveTo(w, 0, w, h * 0.06);
    context.lineTo(w, h * 0.94);
    context.quadraticCurveTo(w, h, w - h * 0.06, h);
    context.lineTo(cut, h);
    context.lineTo(0, h - cut);
    context.lineTo(0, cut);
    context.closePath();
    context.moveTo(cut * 0.94, h / 2);
    context.arc(cut * 0.72, h / 2, cut * 0.22, 0, TAU, true);
    context.fill();
  });
}

function ticket(context: Context, w: number, h: number): void {
  const bite = Math.min(h * 0.13, w * 0.1);
  const tear = w * 0.74;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(tear - bite, 0);
  context.arc(tear, 0, bite, Math.PI, 0, true);
  context.lineTo(w, 0);
  context.lineTo(w, h);
  context.lineTo(tear + bite, h);
  context.arc(tear, h, bite, 0, Math.PI, true);
  context.lineTo(0, h);
  context.closePath();

  for (let y = bite * 1.7; y < h - bite * 1.4; y += h * 0.085) {
    // The other way around, which makes holes.
    context.moveTo(tear + h * 0.014, y);
    context.arc(tear, y, h * 0.014, 0, TAU, true);
  }

  context.fill();
}

const paperclip = centered((context) => {
  context.save();
  context.lineCap = "round";
  context.lineJoin = "round";
  context.beginPath();
  // The box is three times as high as it is wide.
  context.scale(1, 1 / 2.6);
  context.moveTo(-22, 62);
  context.lineTo(-22, -62);
  context.arc(8, -62, 30, Math.PI, 0);
  context.lineTo(38, 84);
  context.arc(-2, 84, 40, 0, Math.PI);
  context.lineTo(-42, -84);
  context.arc(-2, -84, 40, Math.PI, Math.PI * 1.6);
  context.lineWidth = 7.5;
  context.stroke();
  context.restore();
});

/** The round stamp of a post office, with the waves that go over the postage stamp. */
function postmark(context: Context, w: number, full: number): void {
  // In a narrow box the stamp gets smaller, so it stays inside.
  const h = Math.min(full, w * 0.48);
  const r = h / 2;
  context.save();
  context.translate(0, (full - h) / 2);
  context.lineWidth = h * 0.022;
  context.beginPath();
  context.arc(r, r, r * 0.96, 0, TAU);
  context.moveTo(r + r * 0.6, r);
  context.arc(r, r, r * 0.6, 0, TAU);
  context.stroke();

  for (let i = 0; i < 5; i++) {
    context.beginPath();

    for (let x = r * 2.06; x <= w; x += h * 0.02) {
      context.lineTo(x, h * (0.26 + i * 0.12) + Math.sin((x / h) * 13) * h * 0.024);
    }

    context.stroke();
  }

  context.beginPath();

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * TAU;
    context.moveTo(r + Math.cos(angle) * r * 0.7, r + Math.sin(angle) * r * 0.7);
    context.lineTo(r + Math.cos(angle) * r * 0.86, r + Math.sin(angle) * r * 0.86);
  }

  context.moveTo(r * 0.66, r * 0.84);
  context.lineTo(r * 1.34, r * 0.84);
  context.moveTo(r * 0.56, r);
  context.lineTo(r * 1.44, r);
  context.moveTo(r * 0.66, r * 1.16);
  context.lineTo(r * 1.34, r * 1.16);
  context.stroke();
  context.restore();
}

const globe = centered((context) => {
  context.lineWidth = 2.2;
  context.beginPath();

  for (const width of [48, 34, 17]) {
    context.moveTo(width, 0);
    context.ellipse(0, 0, width, 48, 0, 0, TAU);
  }

  context.moveTo(0, -48);
  context.lineTo(0, 48);

  for (const y of [-32, -16, 0, 16, 32]) {
    const x = Math.sqrt(48 ** 2 - y ** 2);
    context.moveTo(-x, y);
    context.lineTo(x, y);
  }

  context.stroke();
});

const target = centered((context) => {
  context.beginPath();

  for (const radius of [50, 40, 30, 20, 10]) {
    context.moveTo(radius, 0);
    // Every second one is a hole.
    context.arc(0, 0, radius, 0, TAU, radius % 20 === 0);
  }

  context.fill();
});

function checker(context: Context, w: number, h: number): void {
  const size = h / 3;
  const columns = Math.max(1, Math.round(w / size));
  context.beginPath();

  for (let column = 0; column < columns; column++) {
    for (let row = column % 2; row < 3; row += 2) {
      context.rect((column * w) / columns, row * size, w / columns, size);
    }
  }

  context.fill();
}

export const MARKS: Record<MarkKind, Mark> = {
  /* With a pen */
  circle: {
    name: "Circle",
    size: [460, 300],
    draw: pen(3.2, [
      [
        [66, 10],
        [40, 5],
        [14, 18],
        [3, 46],
        [14, 78],
        [44, 94],
        [78, 86],
        [96, 58],
        [90, 26],
        [64, 8],
        [36, 9],
        [14, 26],
        [8, 50],
      ],
    ]),
  },
  underline: {
    name: "Underline",
    size: [460, 64],
    draw: pen(17, [
      [
        [2, 34],
        [34, 20],
        [70, 16],
        [97, 24],
        [97, 24],
        [66, 36],
        [36, 54],
        [30, 64],
        [52, 62],
        [80, 72],
      ],
    ]),
  },
  squiggle: {
    name: "Squiggle",
    size: [460, 70],
    draw: pen(15, [
      Array.from({ length: 15 }, (_, i): Point => [3 + i * 6.7, i % 2 ? 78 - i * 0.8 : 24 + i]),
    ]),
  },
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
  arrow: {
    name: "Arrow",
    size: [260, 190],
    draw: pen(4.6, [
      [
        [5, 12],
        [14, 44],
        [38, 70],
        [68, 77],
        [94, 70],
      ],
      [
        [74, 48],
        [86, 60],
        [95, 70],
        [95, 70],
        [84, 80],
        [76, 95],
      ],
    ]),
  },
  loop: {
    name: "Loop arrow",
    size: [330, 200],
    draw: pen(4.4, [
      [
        [4, 74],
        [22, 82],
        [42, 70],
        [53, 42],
        [46, 14],
        [33, 14],
        [30, 38],
        [42, 62],
        [64, 68],
        [94, 48],
      ],
      [
        [76, 42],
        [87, 44],
        [96, 47],
        [96, 47],
        [92, 62],
        [89, 76],
      ],
    ]),
  },
  rays: {
    name: "Rays",
    size: [170, 150],
    draw: pen(7, [
      [
        [12, 58],
        [20, 74],
        [30, 92],
      ],
      [
        [44, 8],
        [48, 40],
        [51, 74],
      ],
      [
        [91, 34],
        [80, 56],
        [68, 80],
      ],
    ]),
  },
  heart: {
    name: "Heart",
    size: [190, 170],
    draw: pen(6.4, [
      [
        [53, 29],
        [42, 10],
        [20, 8],
        [6, 28],
        [13, 56],
        [34, 78],
        [51, 94],
        [51, 94],
        [70, 74],
        [91, 48],
        [92, 20],
        [75, 7],
        [57, 17],
        [49, 38],
      ],
    ]),
  },
  star: {
    name: "Star",
    size: [180, 180],
    draw: pen(6, [
      [
        [22, 93],
        [50, 6],
        [50, 6],
        [79, 92],
        [79, 92],
        [4, 38],
        [4, 38],
        [96, 35],
        [96, 35],
        [18, 95],
      ],
    ]),
  },
  asterisk: {
    name: "Asterisk",
    size: [150, 150],
    draw: pen(10, [
      [
        [49, 6],
        [51, 48],
        [48, 94],
      ],
      [
        [11, 29],
        [50, 51],
        [89, 73],
      ],
      [
        [88, 24],
        [50, 49],
        [13, 76],
      ],
    ]),
  },
  flower: { name: "Flower", size: [210, 210], draw: pen(4.6, [daisy(6)]) },
  sun: {
    name: "Sun",
    size: [210, 210],
    draw: pen(4.8, [
      [
        [55, 28],
        [38, 30],
        [28, 46],
        [33, 64],
        [50, 72],
        [67, 65],
        [73, 48],
        [64, 32],
        [48, 27],
      ],
      ...Array.from({ length: 9 }, (_, i): Point[] => {
        const angle = (i / 9) * TAU + 0.2;
        const far = 45 + (i % 3) * 2;

        return [33, (33 + far) / 2, far].map((radius, at): Point => [
          50 + Math.cos(angle + at * 0.03) * radius,
          50 + Math.sin(angle + at * 0.03) * radius,
        ]);
      }),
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
  bow: {
    name: "Bow",
    size: [260, 200],
    draw: pen(4.4, [
      [
        [46, 38],
        [30, 14],
        [10, 10],
        [5, 34],
        [16, 58],
        [34, 54],
        [46, 42],
        [54, 38],
        [70, 14],
        [90, 8],
        [96, 32],
        [86, 56],
        [68, 54],
        [54, 42],
        [46, 36],
        [45, 46],
        [55, 46],
        [55, 37],
      ],
      [
        [47, 47],
        [40, 68],
        [24, 92],
      ],
      [
        [53, 47],
        [61, 68],
        [79, 90],
      ],
    ]),
  },
  cross: {
    name: "Cross",
    size: [130, 130],
    draw: pen(10, [
      [
        [9, 10],
        [46, 46],
        [91, 92],
      ],
      [
        [90, 7],
        [54, 48],
        [10, 91],
      ],
    ]),
  },
  check: {
    name: "Tick",
    size: [160, 130],
    draw: pen(10, [
      [
        [6, 56],
        [20, 70],
        [34, 92],
        [34, 92],
        [58, 44],
        [94, 8],
      ],
    ]),
  },
  brush: { name: "Brush stroke", size: [640, 150], draw: brush },
  highlighter: { name: "Highlighter", size: [560, 84], draw: highlighter },

  /* Shapes */
  sparkle: {
    name: "Sparkle",
    size: [170, 170],
    draw: solid("M50 0C53 34 66 47 100 50 66 53 53 66 50 100 47 66 34 53 0 50 34 47 47 34 50 0Z"),
  },
  twinkle: {
    name: "Eight-point star",
    size: [230, 230],
    draw: solid(closed(around(16, (i) => (i % 2 ? 13 : i % 4 ? 34 : 50)))),
  },
  burst: {
    name: "Burst",
    size: [300, 300],
    draw: solid(closed(around(40, (i) => (i % 2 ? 42 : 50)))),
  },
  badge: {
    name: "Badge",
    size: [300, 300],
    draw: solid(closed(around(180, (_, angle) => 45.5 + 4.5 * Math.cos(angle * 12)))),
  },
  petals: {
    name: "Petals",
    size: [260, 260],
    draw: centered((context) => {
      context.beginPath();

      for (let i = 0; i < 6; i++) {
        const angle = (i / 6) * TAU - TAU / 4;
        const [x, y] = [Math.cos(angle) * 30, Math.sin(angle) * 30];
        context.moveTo(x + 19, y);
        context.arc(x, y, 19, 0, TAU);
      }

      context.moveTo(24, 0);
      context.arc(0, 0, 24, 0, TAU);
      context.moveTo(11, 0);
      context.arc(0, 0, 11, 0, TAU, true);
      // The middle stays open, although several petals lie over each other.
      context.fill();
    }),
  },
  clover: {
    name: "Clover",
    size: [240, 240],
    draw: solid(
      "M50 50C30 50 2 48 2 26 2 11 13 2 26 2 48 2 50 30 50 50 50 30 52 2 74 2 87 2 98 11 98 26 98 48 70 50 50 50 70 50 98 52 98 74 98 87 87 98 74 98 52 98 50 70 50 50 50 70 48 98 26 98 13 98 2 87 2 74 2 52 30 50 50 50Z",
    ),
  },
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
  target: { name: "Target", size: [320, 320], draw: target },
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
  checker: { name: "Checks", size: [540, 135], draw: checker },
  globe: { name: "Globe", size: [260, 260], draw: globe },

  /* Paper and other things */
  tape: { name: "Tape", size: [230, 66], draw: tape },
  scrap: { name: "Torn paper", size: [520, 380], draw: scrap },
  note: { name: "Note", size: [340, 340], draw: note },
  tag: { name: "Tag", size: [380, 190], draw: tag },
  ticket: { name: "Ticket", size: [520, 220], draw: ticket },
  paperclip: { name: "Paper clip", size: [60, 156], draw: paperclip },
  postmark: { name: "Postmark", size: [420, 200], draw: postmark },
  barcode: { name: "Barcode", size: [600, 130], draw: barcode },
  filmstrip: { name: "Film strip", size: [2160, 440], draw: filmstrip },

  /* Only parts of a design */
  clip: { name: "Peg", size: [34, 92], draw: clip },
  string: { name: "String", size: [2160, 90], draw: string },
};

/** The ones that people add by hand. The others are parts of a design. */
export const DRAWINGS: { name: string; marks: MarkKind[] }[] = [
  {
    name: "With a pen",
    marks: [
      "circle",
      "underline",
      "squiggle",
      "arrow",
      "loop",
      "rays",
      "heart",
      "star",
      "flower",
      "bow",
      "smile",
      "sun",
      "asterisk",
      "spiral",
      "scribble",
      "cross",
      "check",
      "brush",
      "highlighter",
    ],
  },
  {
    name: "Shapes",
    marks: [
      "sparkle",
      "twinkle",
      "burst",
      "badge",
      "petals",
      "clover",
      "target",
      "globe",
      "disc",
      "ring",
      "half",
      "arch",
      "pill",
      "block",
      "line",
      "checker",
    ],
  },
  {
    name: "Paper and tape",
    marks: [
      "tape",
      "scrap",
      "note",
      "tag",
      "ticket",
      "paperclip",
      "postmark",
      "barcode",
      "filmstrip",
    ],
  },
];
