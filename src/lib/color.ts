import type { Palette } from "./types";

type Triple = [number, number, number];
/** Lightness 0 to 1, chroma from 0, hue in degrees: colours as people see them. */
interface Lch {
  l: number;
  c: number;
  h: number;
}

const toLinear = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const fromLinear = (v: number) => (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055);

function parseHex(hex: string): Triple {
  const n = Number.parseInt(hex.slice(1), 16);

  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

const toHex = (rgb: number[]): string =>
  `#${rgb
    .map((v) =>
      Math.round(Math.min(255, Math.max(0, v)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;

function toLab([r, g, b]: number[]): Triple {
  const [lr, lg, lb] = [toLinear(r! / 255), toLinear(g! / 255), toLinear(b! / 255)];
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function lchOf(hex: string): Lch {
  const [l, a, b] = toLab(parseHex(hex));

  return { l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI };
}

/** Colours that a screen cannot show lose some chroma until it can. */
function fromLch({ l, c, h }: Lch): string {
  for (let chroma = c; ; chroma -= 0.01) {
    const a = Math.max(0, chroma) * Math.cos((h * Math.PI) / 180);
    const b = Math.max(0, chroma) * Math.sin((h * Math.PI) / 180);
    const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
      4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S,
      -1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S,
      -0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S,
    ];

    if (chroma <= 0 || rgb.every((v) => v > -0.001 && v < 1.001)) {
      return toHex(rgb.map((v) => fromLinear(Math.min(1, Math.max(0, v))) * 255));
    }
  }
}

function luminance(hex: string): number {
  const [r, g, b] = parseHex(hex).map((v) => toLinear(v / 255)) as Triple;

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** From 1 to 21, as in the web accessibility guidelines. */
export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];

  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** The main colours of some pixels, the most common one first. */
export function mainColors(pixels: Uint8ClampedArray, count = 5): string[] {
  const points: Triple[] = [];

  for (let i = 0; i < pixels.length; i += 4) {
    points.push(toLab([pixels[i]!, pixels[i + 1]!, pixels[i + 2]!]));
  }

  let centers = Array.from(
    { length: count },
    (_, i) => points[Math.floor(((i + 0.5) / count) * points.length)]!,
  );
  let sizes: number[] = [];

  for (let round = 0; round < 8; round++) {
    const sums = centers.map(() => [0, 0, 0, 0]);

    for (const point of points) {
      let best = 0;
      let bestDistance = Infinity;

      for (const [i, center] of centers.entries()) {
        const distance =
          (point[0] - center[0]) ** 2 +
          4 * (point[1] - center[1]) ** 2 +
          4 * (point[2] - center[2]) ** 2;

        if (distance < bestDistance) {
          best = i;
          bestDistance = distance;
        }
      }

      const sum = sums[best]!;
      sum[0]! += point[0];
      sum[1]! += point[1];
      sum[2]! += point[2];
      sum[3]! += 1;
    }

    sizes = sums.map((sum) => sum[3]!);
    centers = sums.map((sum, i) =>
      sum[3] ? [sum[0]! / sum[3], sum[1]! / sum[3], sum[2]! / sum[3]] : centers[i]!,
    );
  }

  return centers
    .map(([l, a, b], i) => ({
      size: sizes[i]!,
      hex: fromLch({ l, c: Math.hypot(a, b), h: (Math.atan2(b, a) * 180) / Math.PI }),
    }))
    .filter(({ size }) => size > 0)
    .toSorted((a, b) => b.size - a.size)
    .map(({ hex }) => hex);
}

/** Palettes in the colours of the photos themselves. Text stays readable on each of them. */
export function palettesFrom(colors: string[]): { name: string; palette: Palette }[] {
  if (colors.length === 0) {
    return [];
  }

  const all = colors.map(lchOf);
  const vivid = all.toSorted((a, b) => b.c - a.c);
  const main = vivid[0]!;
  const apart = (a: Lch, b: Lch) => Math.abs(((a.h - b.h + 540) % 360) - 180);
  const other = vivid.find((color) => apart(color, main) > 50 && color.c > 0.04) ?? {
    ...main,
    h: main.h + 160,
  };
  const calm = all.toSorted((a, b) => a.c - b.c)[Math.floor(all.length / 3)]!;
  const strong = (color: Lch, l: number) =>
    fromLch({ l, c: Math.min(0.19, Math.max(0.11, color.c * 1.2)), h: color.h });
  const pale = (color: Lch, l: number, c: number) =>
    fromLch({ l, c: Math.min(c, color.c + 0.01), h: color.h });

  return [
    {
      name: "Light",
      palette: {
        paper: pale(calm, 0.955, 0.018),
        ink: pale(main, 0.25, 0.05),
        accent: strong(main, 0.56),
        soft: pale(other, 0.87, 0.06),
      },
    },
    {
      name: "Deep",
      palette: {
        paper: pale(main, 0.25, 0.06),
        ink: pale(other, 0.95, 0.025),
        accent: strong(other, 0.76),
        soft: pale(main, 0.36, 0.07),
      },
    },
    {
      name: "Bold",
      palette: {
        paper: fromLch({ l: 0.82, c: Math.min(0.12, main.c + 0.03), h: main.h }),
        ink: pale(main, 0.22, 0.06),
        accent: strong(other, 0.5),
        soft: pale(main, 0.93, 0.04),
      },
    },
  ];
}
