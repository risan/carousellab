import { COLUMNS, TILE, WIDTH } from "../formats";
import type { Rect } from "../geometry";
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
  titles: ["Full frame", "Wide shot", "One take"],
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
  titles: ["Camera roll", "Unsorted", "Everything"],
  remarks: ["Untitled"],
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

const tight = { font: "tight", tracking: -0.055, leading: 1 } as const;

export const checkers: GridDesign = {
  id: "grid-checkers",
  name: "Checkerboard",
  mood: "Photos and words take turns",
  palette: "cobalt",
  backdrop: "plain",
  film: "kodak_portra_400",
  fonts: ["tight", "tight-medium"],
  frame: "none",
  titles: ["meanwhile", "elsewhere", "so far"],
  remarks: ["later", "and then", "around here", "again", "next", "etc."],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const photos = photoTiles(rows, shapes.length);
    const isTaken = (x: number, y: number) =>
      photos.some(([px, py, size]) => x >= px && x < px + size && y >= py && y < py + size);

    for (const [x, y, size] of photos) {
      k.photo(x * WIDTH, y * TILE, size * WIDTH, size * TILE);
    }

    let words = 0;

    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < COLUMNS; column++) {
        if (isTaken(column, row)) {
          continue;
        }

        const [x, y] = [column * WIDTH, row * TILE];
        const isDark = words % 2 === 0;
        const color = isDark ? "paper" : "ink";
        k.mark("block", x, y, WIDTH, TILE, { color: isDark ? "ink" : "paper" });

        if (words === 0) {
          k.title(x + 70, y + 70, 940, { ...tight, size: 290, lines: 3, color });
        } else {
          const text = words === 1 ? k.words.when : k.remark(words - 2);
          const place = { size: 250, lines: 3, anchor: "bottom", color } as const;
          k.text(text, x + 70, y + TILE - 90, 940, { ...tight, ...place });
        }

        words++;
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
  titles: ["camera roll", "lately", "leftovers"],
  remarks: ["this one"],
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
  titles: ["Elsewhere", "Go outside", "Back late"],
  remarks: ["This way", "Rain or shine", "As seen here"],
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
  titles: ["On loan", "Room 4", "Selected works"],
  remarks: ["Untitled"],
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

export const editorial: GridDesign = {
  id: "grid-editorial",
  name: "Editorial",
  mood: "Magazine cover across your profile",
  palette: "cocoa",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["bodoni", "hanken"],
  frame: "keyline",
  titles: ["Volume One", "Atelier", "Off Hours"],
  remarks: ["Issue 01", "Special edition", "Collected works"],
  draw: (k, shapes) => {
    const meta = { font: "hanken", size: 54, caps: true, tracking: 0.12, lines: 1 } as const;

    // Place the masthead cleanly inside column 1 (0..1080) so vertical seams never slice a letter.
    k.text(k.remark(), 96, 120, 888, meta);
    k.mark("line", 96, 204, 240, 3, { color: "accent" });
    k.title(96, 260, 888, { font: "bodoni", size: 290, leading: 0.94, lines: 3 });
    k.text(k.words.when, 96, TILE - 110, 888, { ...meta, anchor: "bottom" });

    if (k.H === TILE) {
      if (shapes.length > 0) {
        const box = { x: WIDTH + 60, y: 120, w: 2 * WIDTH - 156, h: k.H - 240 };

        for (const { x, y, w, h } of framesIn(k, shapes.slice(0, 2), box, 64)) {
          k.photo(x, y, w, h, { frame: "keyline" });
        }
      }

      return;
    }

    if (shapes.length === 0) {
      return;
    }

    // Row 1 cols 2-3: wide hero photo cleanly framed in the top-right two posts (or full-height when only 1 photo).
    if (shapes.length === 1) {
      k.photo(WIDTH + 60, 120, 2 * WIDTH - 156, k.H - 240, { frame: "keyline" });
      k.mark("block", 96, TILE + 60, WIDTH - 192, k.H - TILE - 180, { color: "soft" });

      return;
    }

    k.photo(WIDTH + 60, 120, 2 * WIDTH - 156, TILE - 220, { frame: "keyline" });

    // Remaining rows: 3-column aligned frames spanning full width so no exported post is ever blank.
    const rest = shapes.slice(1);
    const cols = Math.min(rest.length, COLUMNS);
    const colW = (W - 192 - 96 * (cols - 1)) / cols;

    for (let i = 0; i < cols; i++) {
      k.photo(96 + i * (colW + 96), TILE + 60, colW, k.H - TILE - 180, { frame: "keyline" });
    }
  },
};

/**
 * Distributes up to `rows * 3` photos across Instagram's 1080x1440 rows so every photo row spans all 3 columns
 * cleanly with zero empty exported tiles (while keeping 3-col photos strictly inside individual tiles).
 */
function tileGrid(
  rows: number,
  count: number,
  padX: number,
  padY: number,
  reserveBottomRow = true,
): {
  cells: { x: number; y: number; w: number; h: number; col: number; row: number }[];
  usedRows: number;
} {
  if (count === 0) {
    return { cells: [], usedRows: 0 };
  }

  const maxPhotoRows =
    reserveBottomRow && rows > 1 && count <= (rows - 1) * COLUMNS ? rows - 1 : rows;

  if (count === 1) {
    const availH = maxPhotoRows * TILE - 2 * padY;

    return {
      cells: [{ x: padX, y: padY, w: W - 2 * padX, h: availH, col: 0, row: 0 }],
      usedRows: maxPhotoRows,
    };
  }

  const photoRows = Math.min(maxPhotoRows, count);
  const placed = Math.min(count, photoRows * COLUMNS);
  const cells: { x: number; y: number; w: number; h: number; col: number; row: number }[] = [];
  const rowH = (maxPhotoRows * TILE) / photoRows;

  for (let row = 0; row < photoRows; row++) {
    const base = Math.floor(placed / photoRows);
    const perRow = Math.min(COLUMNS, base + (row < placed % photoRows ? 1 : 0));
    const cellW = perRow === COLUMNS ? WIDTH - 2 * padX : (W - (perRow + 1) * padX) / perRow;
    const cellH = rowH - 2 * padY;

    for (let col = 0; col < perRow; col++) {
      const x = perRow === COLUMNS ? col * WIDTH + padX : padX + col * (cellW + padX);
      cells.push({ x, y: row * rowH + padY, w: cellW, h: cellH, col, row });
    }
  }

  return { cells, usedRows: maxPhotoRows };
}

export const arches: GridDesign = {
  id: "grid-arches",
  name: "Arches",
  mood: "Sculptural arched photo windows",
  palette: "grape",
  backdrop: "paper",
  film: "fujifilm_pro_400h",
  fonts: ["italiana", "newsreader-italic"],
  frame: "arch",
  titles: ["Sunlit rooms", "Colonnade", "Quiet hours"],
  remarks: ["Selected"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const padX = 72;
    const { cells, usedRows } = tileGrid(rows, shapes.length, padX, 96);

    for (const { x, y, w, h, col, row } of cells) {
      k.photo(x, y, w, h, { frame: (row + col) % 2 === 0 ? "arch" : "oval" });
    }

    if (rows > 1 && usedRows < rows) {
      const bandTop = (rows - 1) * TILE;
      k.title(padX, bandTop + TILE * 0.52, WIDTH - 2 * padX, {
        font: "italiana",
        size: 196,
        leading: 0.95,
        lines: 2,
      });
      k.mark("sparkle", WIDTH + (WIDTH - 96) / 2, bandTop + TILE * 0.5 - 48, 96, 96, {
        color: "accent",
      });
      k.text(k.words.when, 2 * WIDTH + padX, bandTop + TILE * 0.54, WIDTH - 2 * padX, {
        font: "newsreader-italic",
        size: 76,
        align: "right",
        lines: 1,
      });
    }
  },
};

export const contactGrid: GridDesign = {
  id: "grid-contact",
  name: "Contact roll",
  mood: "35mm film strips across the grid",
  palette: "darkroom",
  backdrop: "plain",
  film: "kodak_ektar_100",
  fonts: ["mono", "mono"],
  frame: "none",
  titles: ["ROLL 01", "36 EXPOSURES", "SELECTS"],
  remarks: ["CONTACT SHEET"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const total = Math.min(shapes.length, rows * 4);
    const stripH = 1140;
    const innerH = stripH * 0.74;
    const inset = stripH * 0.13;

    // Draw a 35mm film strip across every exported row so no exported post is ever blank.
    const counts = Array.from(
      { length: rows },
      (_, row) => Math.floor(total / rows) + (row < total % rows ? 1 : 0),
    );
    const slots: { x: number; top: number; frameW: number; index: number }[] = [];
    let placed = 0;

    // 1. All structural film strips first so layout replacements stay above them.
    for (let row = 0; row < rows; row++) {
      const top = row * TILE + (TILE - stripH) / 2;
      k.mark("filmstrip", 0, top, W, stripH, { color: "ink" });
      const perRow = counts[row]!;

      if (perRow === 0) {
        continue;
      }

      const isThree = perRow === COLUMNS;
      const margin = isThree ? 48 : 90;
      const gap = isThree ? 96 : 36;
      const frameW = (W - 2 * margin - gap * (perRow - 1)) / perRow;

      for (let col = 0; col < perRow; col++) {
        slots.push({ x: margin + col * (frameW + gap), top, frameW, index: placed++ });
      }
    }

    // 2. All photos above the strips.
    for (const { x, top, frameW } of slots) {
      k.photo(x, top + inset, frameW, innerH);
    }

    // 3. Labels and subtle red-pencil mark around the selected frame number (never obstructing photos).
    const focus = slots.length > 0 ? Math.min(slots.length - 1, Math.floor(counts[0]! / 2)) : -1;

    for (const { x, top, frameW, index } of slots) {
      k.text(`${k.number(index)}A`, x, top + stripH + 20, Math.min(frameW, 300), {
        font: "mono",
        size: 56,
        lines: 1,
        color: "ink",
      });

      if (index === focus) {
        k.mark("circle", x - 20, top + stripH + 4, 152, 92, {
          color: "accent",
          rot: -4,
        });
      }
    }
  },
};

export const stamps: GridDesign = {
  id: "grid-stamps",
  name: "Postage sheet",
  mood: "Perforated stamps and postmark",
  palette: "forest",
  backdrop: "paper",
  film: "kodak_kodachrome_64",
  fonts: ["instrument-italic", "newsreader-italic"],
  frame: "stamp",
  titles: ["Par avion", "Air mail", "Postage paid"],
  remarks: ["Greetings"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const padX = 76;
    const { cells, usedRows } = tileGrid(rows, shapes.length, padX, 88);

    for (const [i, { x, y, w, h }] of cells.entries()) {
      k.photo(x, y, w, h, {
        frame: "stamp",
        shadow: true,
        rot: (i % 2 === 0 ? -1 : 1) * 1.4,
      });
    }

    if (rows > 1 && usedRows < rows) {
      const bandTop = (rows - 1) * TILE;
      k.title(padX, bandTop + TILE * 0.52, WIDTH - 2 * padX, {
        font: "instrument-italic",
        size: 196,
        leading: 0.95,
        lines: 2,
        color: "ink",
      });
      k.mark("postmark", WIDTH + 220, bandTop + TILE * 0.5 - 115, 620, 250, {
        color: "ink",
        rot: -5,
      });
      k.text(k.words.when, 2 * WIDTH + padX, bandTop + TILE * 0.54, WIDTH - 2 * padX, {
        font: "newsreader-italic",
        size: 76,
        align: "right",
        lines: 1,
      });
    }
  },
};

function panoramaCard(k: Kit, x: number, y: number): void {
  const meta = { font: "hanken", size: 50, caps: true, tracking: 0.14, lines: 1 } as const;
  k.text(k.remark(), x, y + 100, WIDTH - 144, meta);
  k.mark("line", x, y + 186, 200, 3, { color: "accent" });
  k.title(x, y + 240, WIDTH - 144, { font: "bodoni", size: 240, leading: 0.95, lines: 3 });
  k.text(k.words.when, x, y + TILE - 100, WIDTH - 144, { ...meta, anchor: "bottom" });
}

export const panorama: GridDesign = {
  id: "grid-panorama",
  name: "Panorama",
  mood: "Full-width widescreen band and plates",
  palette: "plaster",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["bodoni", "hanken"],
  frame: "none",
  titles: ["Panorama", "Horizon", "Exhibition"],
  remarks: ["Series I", "Gallery", "Archive"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;

    if (rows === 1) {
      panoramaCard(k, 72, 0);

      if (shapes.length > 0) {
        k.photo(WIDTH + 48, 84, 2 * WIDTH - 120, TILE - 168);
      }

      return;
    }

    if (rows === 2) {
      if (shapes.length > 0) {
        k.photo(0, 84, W, TILE - 168);
      }

      if (shapes.length <= 1) {
        k.mark("block", 72, TILE + 84, 2 * WIDTH - 120, TILE - 168, { color: "soft" });
      } else if (shapes.length === 2) {
        k.photo(72, TILE + 84, 2 * WIDTH - 120, TILE - 168);
      } else {
        k.photo(64, TILE + 84, WIDTH - 128, TILE - 168);
        k.photo(WIDTH + 64, TILE + 84, WIDTH - 128, TILE - 168);
      }

      panoramaCard(k, 2 * WIDTH + 72, TILE);

      return;
    }

    // 3 rows: row 1 gallery plates, row 2 uninterrupted 3-post panorama, row 3 wide plate(s) + title card.
    if (shapes.length === 1) {
      k.photo(0, 84, W, 2 * TILE - 168);
      k.mark("block", 64, 2 * TILE + 84, 2 * WIDTH - 128, TILE - 168, { color: "soft" });
      panoramaCard(k, 2 * WIDTH + 72, 2 * TILE);

      return;
    }

    if (shapes.length > 1) {
      const topCount = Math.min(3, Math.max(1, shapes.length - 1));
      const topW = topCount === COLUMNS ? WIDTH - 128 : (W - 128 - 64 * (topCount - 1)) / topCount;

      for (let col = 0; col < topCount; col++) {
        const x = topCount === COLUMNS ? col * WIDTH + 64 : 64 + col * (topW + 64);
        k.photo(x, 84, topW, TILE - 168);
      }

      // Row 2: edge-to-edge 3-column horizontal panorama.
      k.photo(0, TILE + 84, W, TILE - 168);

      const left = shapes.length - topCount - 1;

      if (left === 0) {
        k.mark("block", 64, 2 * TILE + 84, 2 * WIDTH - 128, TILE - 168, { color: "soft" });
      } else if (left === 1) {
        k.photo(64, 2 * TILE + 84, 2 * WIDTH - 128, TILE - 168);
      } else {
        k.photo(64, 2 * TILE + 84, WIDTH - 128, TILE - 168);
        k.photo(WIDTH + 64, 2 * TILE + 84, WIDTH - 128, TILE - 168);
      }
    }

    panoramaCard(k, 2 * WIDTH + 72, 2 * TILE);
  },
};

export const swiss: GridDesign = {
  id: "grid-swiss",
  name: "Swiss index",
  mood: "Numbered editorial grid on white",
  palette: "newsstand",
  backdrop: "plain",
  film: "kodak_kodachrome_64",
  fonts: ["archivo", "mono"],
  frame: "none",
  titles: ["INDEX", "CATALOGUE", "ARCHIVE"],
  remarks: ["PLATE", "SERIES", "STUDY", "ENTRY", "NOTE", "PROOF", "FRAME", "PRINT", "SHEET"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const pad = 56;
    const slots = Math.min(shapes.length, rows * COLUMNS);

    if (slots === 0) {
      k.text("01", pad, 48, 220, { font: "archivo", size: 64, lines: 1, color: "accent" });
      k.mark("line", pad, 134, W - 2 * pad, 4, { color: "ink" });
      k.title(pad, 190, W - 2 * pad, { font: "archivo", size: 170, caps: true, lines: 2 });

      return;
    }

    // Span each row's photos cleanly across all 3 columns so small photo sets never produce blank exported tiles.
    const usedRows = Math.min(rows, slots);
    const rowH = k.H / usedRows;
    let index = 0;

    for (let row = 0; row < usedRows; row++) {
      const base = Math.floor(slots / usedRows);
      const perRow = Math.min(COLUMNS, base + (row < slots % usedRows ? 1 : 0));
      const cellW = W / perRow;
      const ty = row * rowH;

      for (let col = 0; col < perRow; col++) {
        const tx = col * cellW;
        const num = k.number(index);
        const label = index === 0 ? k.words.when : `${k.remark(index)} ${num}`;

        k.text(num, tx + pad, ty + 46, 200, {
          font: "archivo",
          size: 62,
          lines: 1,
          color: index === 0 ? "accent" : "ink",
        });
        k.text(label, tx + 300, ty + 58, cellW - 300 - pad, {
          font: "mono",
          size: 38,
          caps: true,
          align: "right",
          lines: 1,
          color: "ink",
        });
        k.mark("line", tx + pad, ty + 130, cellW - 2 * pad, 3, { color: "ink" });
        k.photo(tx + pad, ty + 158, cellW - 2 * pad, rowH - 158 - pad);
        index++;
      }
    }
  },
};
