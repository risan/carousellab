import type { Rect } from "./geometry";

/** Ready places for photos. Each one is x, y, width and height as shares of the slide. */
export interface Layout {
  name: string;
  /** Leaves this out of the edges, so the paper shows around the photos. */
  margin: number;
  gap: number;
  places: [x: number, y: number, w: number, h: number][];
}

export type GridCell = [col: number, row: number, colSpan: number, rowSpan: number];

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
    name: "Two, wide left",
    margin: M,
    gap: G,
    places: [
      [0, 0, 2 * THIRD, 1],
      [2 * THIRD, 0, THIRD, 1],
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
    name: "Two small, one large",
    margin: M,
    gap: G,
    places: [
      [0, 0, HALF, 0.38],
      [HALF, 0, HALF, 0.38],
      [0, 0.38, 1, 0.62],
    ],
  },
  {
    name: "One left, two right",
    margin: M,
    gap: G,
    places: [
      [0, 0, 0.58, 1],
      [0.58, 0, 0.42, HALF],
      [0.58, HALF, 0.42, HALF],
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
    name: "Three columns",
    margin: M,
    gap: G,
    places: [
      [0, 0, THIRD, 1],
      [THIRD, 0, THIRD, 1],
      [2 * THIRD, 0, THIRD, 1],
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
    name: "Five, mosaic",
    margin: M,
    gap: G,
    places: [
      [0, 0, HALF, 0.54],
      [HALF, 0, HALF, 0.54],
      [0, 0.54, THIRD, 0.46],
      [THIRD, 0.54, THIRD, 0.46],
      [2 * THIRD, 0.54, THIRD, 0.46],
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

const GM = 96;
const GG = 36;

/** Presets tailored for Instagram's 3-column profile grid. */
export const GRID_LAYOUTS: Layout[] = [
  { name: "Full grid", margin: 0, gap: 0, places: [[0, 0, 1, 1]] },
  { name: "One with a border", margin: GM, gap: 0, places: [[0, 0, 1, 1]] },
  {
    name: "Two below each other",
    margin: 0,
    gap: GG,
    places: [
      [0, 0, 1, HALF],
      [0, HALF, 1, HALF],
    ],
  },
  {
    name: "Three columns",
    margin: 0,
    gap: GG,
    places: [
      [0, 0, THIRD, 1],
      [THIRD, 0, THIRD, 1],
      [2 * THIRD, 0, THIRD, 1],
    ],
  },
  {
    name: "Banner and three",
    margin: 0,
    gap: GG,
    places: [
      [0, 0, 1, 0.55],
      [0, 0.55, THIRD, 0.45],
      [THIRD, 0.55, THIRD, 0.45],
      [2 * THIRD, 0.55, THIRD, 0.45],
    ],
  },
  {
    name: "Hero left, two right",
    margin: 0,
    gap: GG,
    places: [
      [0, 0, 2 * THIRD, 1],
      [2 * THIRD, 0, THIRD, HALF],
      [2 * THIRD, HALF, THIRD, HALF],
    ],
  },
  {
    name: "Four",
    margin: GM,
    gap: GG,
    places: [
      [0, 0, HALF, HALF],
      [HALF, 0, HALF, HALF],
      [0, HALF, HALF, HALF],
      [HALF, HALF, HALF, HALF],
    ],
  },
  {
    name: "Six frames (3×2)",
    margin: 0,
    gap: GG,
    places: [0, 1].flatMap((row): Layout["places"] => [
      [0, row * HALF, THIRD, HALF],
      [THIRD, row * HALF, THIRD, HALF],
      [2 * THIRD, row * HALF, THIRD, HALF],
    ]),
  },
  {
    name: "Hero and five",
    margin: 0,
    gap: GG,
    places: [
      [0, 0, 2 * THIRD, 2 * THIRD],
      [2 * THIRD, 0, THIRD, THIRD],
      [2 * THIRD, THIRD, THIRD, THIRD],
      [0, 2 * THIRD, THIRD, THIRD],
      [THIRD, 2 * THIRD, THIRD, THIRD],
      [2 * THIRD, 2 * THIRD, THIRD, THIRD],
    ],
  },
  {
    name: "Nine frames (3×3)",
    margin: 0,
    gap: GG,
    places: [0, 1, 2].flatMap((row): Layout["places"] => [
      [0, row * THIRD, THIRD, THIRD],
      [THIRD, row * THIRD, THIRD, THIRD],
      [2 * THIRD, row * THIRD, THIRD, THIRD],
    ]),
  },
];

/** Builds a custom grid layout from columns, rows, spacing, and optional merged cell spans. */
export function customLayout(
  cols: number,
  rows: number,
  margin: number,
  gap: number,
  cells?: GridCell[],
): Layout {
  const safeCols = Math.max(1, Math.min(6, Math.round(cols)));
  const safeRows = Math.max(1, Math.min(6, Math.round(rows)));
  const items: GridCell[] =
    cells && cells.length > 0
      ? cells
      : Array.from({ length: safeCols * safeRows }, (_, i): GridCell => [
          i % safeCols,
          Math.floor(i / safeCols),
          1,
          1,
        ]);

  return {
    name: `Custom ${safeCols}×${safeRows}`,
    margin: Math.max(0, Math.round(margin)),
    gap: Math.max(0, Math.round(gap)),
    places: items.map(([col, row, colSpan, rowSpan]) => [
      col / safeCols,
      row / safeRows,
      colSpan / safeCols,
      rowSpan / safeRows,
    ]),
  };
}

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
