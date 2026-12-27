import type { Rect } from "./geometry";

/** Ready places for photos. Each one is x, y, width and height as shares of the slide. */
export interface Layout {
  name: string;
  /** Leaves this out of the edges, so the paper shows around the photos. */
  margin: number;
  gap: number;
  places: [x: number, y: number, w: number, h: number][];
}

const G = 24;
const M = 72;
const [THIRD, HALF] = [1 / 3, 1 / 2];

export const LAYOUTS: Layout[] = [
  { name: "Full slide", margin: 0, gap: 0, places: [[0, 0, 1, 1]] },
  { name: "One with a border", margin: M, gap: 0, places: [[0, 0, 1, 1]] },
  { name: "One, with room for words", margin: M, gap: 0, places: [[0, 0, 1, 0.74]] },
  {
    name: "Two next to each other",
    margin: M,
    gap: G,
    places: [
      [0, 0, HALF, 1],
      [HALF, 0, HALF, 1],
    ],
  },
  {
    name: "Two below each other",
    margin: 0,
    gap: G,
    places: [
      [0, 0, 1, HALF],
      [0, HALF, 1, HALF],
    ],
  },
  {
    name: "One large, two small",
    margin: M,
    gap: G,
    places: [
      [0, 0, 1, 0.62],
      [0, 0.62, HALF, 0.38],
      [HALF, 0.62, HALF, 0.38],
    ],
  },
  {
    name: "Three below each other",
    margin: M,
    gap: G,
    places: [
      [0, 0, 1, THIRD],
      [0, THIRD, 1, THIRD],
      [0, 2 * THIRD, 1, THIRD],
    ],
  },
  {
    name: "Four",
    margin: M,
    gap: G,
    places: [
      [0, 0, HALF, HALF],
      [HALF, 0, HALF, HALF],
      [0, HALF, HALF, HALF],
      [HALF, HALF, HALF, HALF],
    ],
  },
  {
    name: "Four, shifted",
    margin: 0,
    gap: G,
    places: [
      [0, 0, HALF, 0.58],
      [HALF, 0, HALF, 0.42],
      [0, 0.58, HALF, 0.42],
      [HALF, 0.42, HALF, 0.58],
    ],
  },
  {
    name: "Six",
    margin: M,
    gap: G,
    places: [0, 1, 2].flatMap((row): Layout["places"] => [
      [0, row * THIRD, HALF, THIRD],
      [HALF, row * THIRD, HALF, THIRD],
    ]),
  },
];

/** The places in pixels, inside of this area. */
export function placesOf({ margin, gap, places }: Layout, area: Rect): Rect[] {
  // The gaps are added once more, because each photo gives one away on its right and at its bottom.
  const [w, h] = [area.w - 2 * margin + gap, area.h - 2 * margin + gap];

  return places.map(([x, y, width, height]) => ({
    x: area.x + margin + x * w,
    y: area.y + margin + y * h,
    w: width * w - gap,
    h: height * h - gap,
  }));
}
