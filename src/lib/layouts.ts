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

const sortCells = (cells: GridCell[]): GridCell[] =>
  cells.toSorted((a, b) => a[1] - b[1] || a[0] - b[0]);

export const gridCells = (cols: number, rows: number): GridCell[] =>
  Array.from({ length: cols * rows }, (_, i): GridCell => [i % cols, Math.floor(i / cols), 1, 1]);

/** Splits a merged cell back into 1x1 tracks, returning the sorted cells and the top-left focus index. */
export function splitCell(cells: GridCell[], index: number): { cells: GridCell[]; focus: number } {
  const [cx, cy, cw, ch] = cells[index]!;
  const split: GridCell[] = [];

  for (let ry = cy; ry < cy + ch; ry++) {
    for (let rx = cx; rx < cx + cw; rx++) {
      split.push([rx, ry, 1, 1]);
    }
  }

  const next = sortCells(cells.toSpliced(index, 1, ...split));
  const focus = Math.max(
    0,
    next.findIndex(([x, y]) => x === cx && y === cy),
  );

  return { cells: next, focus };
}

/** Merges two cells into the minimal rectangle that does not straddle any remaining cell. */
export function mergeCells(
  cells: GridCell[],
  firstIndex: number,
  secondIndex: number,
): { cells: GridCell[]; merged: GridCell; focus: number } {
  const a = cells[firstIndex]!;
  const b = cells[secondIndex]!;
  let minX = Math.min(a[0], b[0]);
  let minY = Math.min(a[1], b[1]);
  let maxX = Math.max(a[0] + a[2], b[0] + b[2]);
  let maxY = Math.max(a[1] + a[3], b[1] + b[3]);

  for (;;) {
    let grew = false;

    for (const [x, y, w, h] of cells) {
      if (x + w <= minX || x >= maxX || y + h <= minY || y >= maxY) {
        continue;
      }

      if (x < minX || y < minY || x + w > maxX || y + h > maxY) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + w);
        maxY = Math.max(maxY, y + h);
        grew = true;
      }
    }

    if (!grew) {
      break;
    }
  }

  const kept = cells.filter(
    ([x, y, w, h]) => x + w <= minX || x >= maxX || y + h <= minY || y >= maxY,
  );
  const merged: GridCell = [minX, minY, maxX - minX, maxY - minY];
  const next = sortCells([...kept, merged]);

  return { cells: next, merged, focus: next.indexOf(merged) };
}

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
  const items: GridCell[] = cells && cells.length > 0 ? cells : gridCells(safeCols, safeRows);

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
