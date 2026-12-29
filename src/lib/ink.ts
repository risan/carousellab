import { random } from "./random";

type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Point = [x: number, y: number];

const TAU = Math.PI * 2;

/** Points on a round line through all given points. The same point twice makes a corner. */
function smooth(points: Point[], steps = 20): Point[] {
  const corner = points.findIndex(
    ([x, y], i) => i > 0 && x === points[i - 1]![0] && y === points[i - 1]![1],
  );

  if (corner > 0) {
    return [...smooth(points.slice(0, corner)), ...smooth(points.slice(corner))];
  }

  const line: Point[] = [];

  for (let i = 0; i < points.length - 1; i++) {
    const p1 = points[i]!;
    const p2 = points[i + 1]!;
    const p0 = points[i - 1] ?? p1;
    const p3 = points[i + 2] ?? p2;

    for (let step = 0; step < steps; step++) {
      const t = step / steps;
      const at = (axis: 0 | 1) =>
        0.5 *
        (2 * p1[axis] +
          (p2[axis] - p0[axis]) * t +
          (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t ** 2 +
          (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t ** 3);
      line.push([at(0), at(1)]);
    }
  }

  return [...line, points.at(-1)!];
}

/**
 * Lines as from a felt pen: they get thicker and thinner, and end thin. The points lie in a square of 100 x 100 that is
 * stretched to the box. The weight is a share of the shorter side.
 */
export const pen =
  (weight: number, strokes: Point[][]) =>
  (context: Context, w: number, h: number): void => {
    const next = random(Math.round(weight * 100) + strokes.length);
    const size = (Math.min(w, h) * weight) / 200;
    context.beginPath();

    for (const stroke of strokes) {
      const line = smooth(stroke).map(([x, y]): Point => [(x * w) / 100, (y * h) / 100]);
      const phase = next() * TAU;
      const last = line.length - 1;
      // Expressive nib pressure: delicate tapered entry/exit tips and natural downstroke swell.
      const radii = line.map((_, i) => {
        const prev = line[Math.max(0, i - 1)]!;
        const curr = line[Math.min(last, i + 1)]!;
        const dx = curr[0] - prev[0];
        const dy = curr[1] - prev[1];
        const len = Math.hypot(dx, dy) || 1;
        // Calligraphic nib angle (~35deg): strokes moving down-right swell, thin cross-strokes narrow.
        const nib = 0.72 + 0.42 * Math.abs((dx * 0.58 + dy * 0.81) / len);
        const taper = Math.min(1, 0.28 + i / 16, 0.22 + (last - i) / 18);
        const wobble = 0.92 + 0.1 * Math.sin(phase + i / 8);

        return size * nib * taper * wobble;
      });

      for (let i = 0; i < line.length; i++) {
        const [x, y] = line[i]!;
        const r = radii[i]!;
        context.moveTo(x + r, y);
        context.arc(x, y, r, 0, TAU);
        const to = line[i + 1];

        if (to) {
          const length = Math.hypot(to[0] - x, to[1] - y) || 1;
          const [nx, ny] = [(to[1] - y) / length, (x - to[0]) / length];
          const r2 = radii[i + 1]!;
          // All parts turn the same way, so they never cancel each other out.
          context.moveTo(x + nx * r, y + ny * r);
          context.lineTo(to[0] + nx * r2, to[1] + ny * r2);
          context.lineTo(to[0] - nx * r2, to[1] - ny * r2);
          context.lineTo(x - nx * r, y - ny * r);
          context.closePath();
        }
      }
    }

    context.fill();
  };

/** One pull of a dry brush: many hairs next to each other, and some of them run out of ink. */
export function brush(context: Context, w: number, h: number): void {
  const next = random(23);
  const hairs = 46;
  const bend = (x: number) => Math.sin((x / w) * 3.4 + 0.4) * h * 0.05;
  context.save();
  context.lineCap = "round";

  for (let i = 0; i < hairs; i++) {
    const across = i / (hairs - 1);
    const edge = Math.abs(across - 0.5) * 2;
    const y = h * (0.08 + across * 0.84);
    let x = w * (0.015 + next() * 0.03 + edge ** 4 * 0.03);
    const end = w * (0.985 - next() * 0.07 - edge ** 3 * 0.05);
    // The hairs dry out towards the end.
    context.lineWidth = (h / hairs) * (1.25 + next() * 0.9);
    const dryness = next() < 0.45 ? 0.3 + next() * 0.5 : 2;
    context.beginPath();

    while (x < end) {
      const isDry = x / w > dryness;
      const stop = Math.min(end, x + w * (isDry ? 0.02 + next() * 0.1 : 0.12));
      context.moveTo(x, y + bend(x));
      context.lineTo(stop, y + bend(stop));
      x = stop + (isDry ? w * (0.01 + next() * 0.05) : 0);
    }

    context.stroke();
  }

  context.restore();
}

/** A closed line with torn paper edges. */
export function tornEdge(
  context: Context,
  w: number,
  h: number,
  seed: number,
  depth: number,
): void {
  const next = random(seed);
  const step = Math.max(3, depth * 0.55);
  const sides: [Point, Point][] = [
    [
      [0, 0],
      [w, 0],
    ],
    [
      [w, 0],
      [w, h],
    ],
    [
      [w, h],
      [0, h],
    ],
    [
      [0, h],
      [0, 0],
    ],
  ];
  context.beginPath();

  for (const [from, to] of sides) {
    const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
    const [dx, dy] = [(to[0] - from[0]) / length, (to[1] - from[1]) / length];
    const phase = next() * TAU;

    for (let at = 0; at < length; at += step) {
      // Inwards, so nothing is outside of the box.
      const inside =
        depth *
        (0.5 + 0.3 * Math.sin(at / (depth * 5) + phase) + (next() - 0.5) * 0.4) *
        Math.min(1, 0.4 + Math.min(at, length - at) / (depth * 2));
      context.lineTo(from[0] + dx * at - dy * inside, from[1] + dy * at + dx * inside);
    }
  }

  context.closePath();
}
