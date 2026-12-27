import { COLUMNS, TILE, WIDTH } from "../formats";
import type { Rect } from "../geometry";
import type { MarkKind } from "../types";
import type { GridDesign, Kit } from "./kit";
import { mosaic } from "./mosaic";
import { taped, tilt } from "./paper";

/** Designs for one picture that covers rows of the profile grid. */

const W = COLUMNS * WIDTH;

/** Frames for the photos, one next to the other. More than 8 in a row of posts would be too small on a profile. */
function framesIn(k: Kit, shapes: number[], box: Rect, gap: number): Rect[] {
  const some = shapes.slice(0, (k.H / TILE) * 8);

  return mosaic(some, box, gap / Math.max(1, some.length / 8), k.next);
}

export const whole: GridDesign = {
  id: "grid-photo",
  name: "One photo",
  mood: "One photo over the whole grid",
  palette: "plaster",
  backdrop: "plain",
  film: "kodak_portra_400",
  fonts: ["instrument", "newsreader-italic"],
  frame: "none",
  titles: ["The long way round", "Slow days", "Soft light"],
  remarks: ["Untitled"],
  draw: (k, shapes) => {
    if (shapes.length > 0) {
      k.photo(0, 0, W, k.H);
    }
  },
};

export const collage: GridDesign = {
  id: "grid-collage",
  name: "Collage",
  mood: "All your photos, edge to edge",
  palette: "newsstand",
  backdrop: "plain",
  film: "kodak_gold_200",
  fonts: ["bodoni", "hanken"],
  frame: "none",
  titles: ["All of it", "The whole trip", "Good company"],
  remarks: ["Worth keeping"],
  draw: (k, shapes) => {
    const box = { x: 0, y: 0, w: W, h: k.H };

    for (const { x, y, w, h } of framesIn(k, shapes, box, 30)) {
      k.photo(x, y, w, h);
    }
  },
};

/** The tiles with a photo, as column and row, and how many tiles each one covers. */
function photoTiles(rows: number, count: number): [x: number, y: number, size: number][] {
  if (rows > 1 && count === 1) {
    return [[1, rows - 2, 2]];
  }

  if (rows > 1 && count === 2) {
    return rows === 2
      ? [
          [0, 0, 1],
          [1, 0, 2],
        ]
      : [
          [0, 0, 2],
          [2, 2, 1],
        ];
  }

  const even: [number, number, number][] = [];
  const odd: [number, number, number][] = [];

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < COLUMNS; x++) {
      ((x + y) % 2 ? odd : even).push([x, y, 1]);
    }
  }

  if (count === 3 && rows === 3) {
    return [0, 1, 2].map((i) => [i, i, 1]);
  }

  return (count >= even.length ? even : odd).slice(0, count);
}

const DRAWN: MarkKind[] = ["flower", "sun", "smile", "heart", "sparkle"];

export const checkers: GridDesign = {
  id: "grid-checkers",
  name: "Checkerboard",
  mood: "Photos, colours and words take turns",
  palette: "sorbet",
  backdrop: "plain",
  film: "kodak_gold_200",
  fonts: ["shrikhand", "hanken-bold"],
  frame: "none",
  titles: ["Oh, hello", "Sweet spot", "Best day ever"],
  remarks: ["More of this", "Yes, again", "Good things only"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const photos = photoTiles(rows, shapes.length);
    const isTaken = (x: number, y: number) =>
      photos.some(([px, py, size]) => x >= px && x < px + size && y >= py && y < py + size);

    for (const [x, y, size] of photos) {
      k.photo(x * WIDTH, y * TILE, size * WIDTH, size * TILE);
    }

    const words = [k.words.when, k.remark(0), k.remark(1)];
    let i = 0;

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        if (isTaken(column, row)) {
          continue;
        }

        const [x, y] = [column * WIDTH, row * TILE];
        const middle = TILE / 2;

        if (i === 0) {
          k.mark("block", x, y, WIDTH, TILE, { color: "ink" });
          k.title(x + 90, y + 100, 900, {
            font: "shrikhand",
            size: 300,
            leading: 0.95,
            lines: 3,
            color: "paper",
          });
        } else if (i % 2) {
          k.mark("block", x, y, WIDTH, TILE, { color: i % 4 === 1 ? "accent" : "soft" });
          const mark = DRAWN[(k.words.title.length + i) % DRAWN.length]!;
          k.mark(mark, x + 270, y + middle - 270, 540, 540, {
            color: i % 4 === 1 ? "paper" : "accent",
          });
        } else {
          const isDark = i % 4 === 0;
          k.mark("block", x, y, WIDTH, TILE, { color: isDark ? "ink" : "paper" });
          k.text(words[(i / 2 - 1) % words.length]!, x + 90, y + TILE - 100, 900, {
            font: "shrikhand",
            size: 190,
            leading: 1,
            lines: 3,
            anchor: "bottom",
            color: isDark ? "paper" : "ink",
          });
        }

        i++;
      }
    }
  },
};

/** The space for the title under the photos. A single row has none. */
const footOf = (k: Kit) => (k.H > TILE ? 560 : 0);

export const pinned: GridDesign = {
  id: "grid-pinned",
  name: "Pinned prints",
  mood: "Prints, tape and a pen",
  palette: "sky",
  backdrop: "grid",
  film: "kodak_gold_200",
  fonts: ["reenie", "reenie"],
  frame: "print",
  titles: ["the best bits", "remember this?", "us, lately"],
  remarks: ["this one!"],
  draw: (k, shapes) => {
    const foot = footOf(k);
    const box = { x: 170, y: 190, w: W - 340, h: k.H - 360 - foot };

    for (const { x, y, w, h } of framesIn(k, shapes, box, 60)) {
      taped(k, x, y, w, h, tilt(k, 3.5), Math.max(210, Math.min(w, h) * 0.24));
    }

    if (foot) {
      k.title(170, k.H - 640, W - 1200, {
        font: "reenie",
        size: 620,
        leading: 0.75,
        lines: 1,
        rot: -2,
      });
      k.mark("underline", 200, k.H - 190, 1500, 110);
      k.text(k.words.when, W - 1000, k.H - 420, 830, {
        font: "reenie",
        size: 220,
        leading: 0.9,
        align: "right",
        rot: -2,
        lines: 1,
      });
    }
  },
};

export const poster: GridDesign = {
  id: "grid-poster",
  name: "Poster",
  mood: "One photo and very large words",
  palette: "clay",
  backdrop: "paper",
  film: "kodak_ektar_100",
  fonts: ["anton", "hanken"],
  frame: "none",
  titles: ["Golden hour", "Stay a while", "Go outside"],
  remarks: ["In good light", "Nothing planned", "Worth the walk"],
  draw: (k, shapes) => {
    const loud = { font: "anton", caps: true, leading: 1.02 } as const;
    const small = { font: "hanken", size: 84, lines: 1 } as const;
    const hasPhoto = shapes.length > 0;

    if (k.H === TILE) {
      k.title(100, 90, 900, { ...loud, size: 380, lines: 3 });
      k.text(k.words.when, 100, k.H - 100, 900, { ...small, size: 60, anchor: "bottom" });

      if (hasPhoto) {
        k.photo(WIDTH, 0, 2 * WIDTH, k.H);
      }

      return;
    }

    if (hasPhoto) {
      k.photo(150, 150, W - 300, k.H - 1500);
    }

    k.title(150, k.H - 290, W - 300, { ...loud, size: 960, lines: 1, anchor: "bottom" });
    k.text(k.words.when, 150, k.H - 140, 1400, { ...small, anchor: "bottom" });
    k.text(k.remark(), W - 1550, k.H - 140, 1400, { ...small, anchor: "bottom", align: "right" });
  },
};

export const wall: GridDesign = {
  id: "grid-wall",
  name: "Gallery wall",
  mood: "Mounted photos with much space",
  palette: "olive",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["instrument", "newsreader-italic"],
  frame: "mat",
  titles: ["Things we kept", "Quiet hour", "Soft light"],
  remarks: ["Study in light"],
  draw: (k, shapes) => {
    const foot = footOf(k) * 0.6;
    const box = { x: 230, y: 230, w: W - 460, h: k.H - 460 - foot };

    for (const { x, y, w, h } of framesIn(k, shapes, box, 130)) {
      k.photo(x, y, w, h, { frame: "mat", shadow: true });
    }

    if (foot) {
      k.title(230, k.H - 200, 1700, {
        font: "instrument",
        size: 260,
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, W - 1230, k.H - 215, 1000, {
        font: "newsreader-italic",
        size: 90,
        align: "right",
        anchor: "bottom",
        lines: 1,
      });
    }
  },
};
