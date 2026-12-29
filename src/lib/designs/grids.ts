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
    const meta = { font: "hanken", size: 68, caps: true, tracking: 0.12, lines: 1 } as const;

    if (k.H === TILE) {
      k.title(120, 130, 900, { font: "bodoni", size: 280, leading: 0.94, lines: 3 });
      k.mark("line", 120, k.H - 240, 840, 4, { color: "soft" });
      k.text(k.words.when, 120, k.H - 120, 840, { ...meta, size: 54, anchor: "bottom" });

      if (shapes.length > 0) {
        const box = { x: WIDTH + 60, y: 120, w: 2 * WIDTH - 180, h: k.H - 240 };

        for (const { x, y, w, h } of framesIn(k, shapes.slice(0, 3), box, 48)) {
          k.photo(x, y, w, h, { frame: "keyline" });
        }
      }

      return;
    }

    k.text(k.remark(), 160, 120, 1200, meta);
    k.text(k.words.when, W - 1360, 120, 1200, { ...meta, align: "right" });
    k.mark("line", 160, 236, W - 320, 4, { color: "soft" });
    k.title(160, 270, W - 320, {
      font: "bodoni",
      size: 560,
      leading: 0.92,
      tracking: -0.03,
      align: "center",
      lines: 1,
    });
    k.mark("line", 160, 840, W - 320, 4, { color: "soft" });

    if (shapes.length > 0) {
      const box = { x: 160, y: 920, w: W - 320, h: k.H - 1080 };

      for (const { x, y, w, h } of framesIn(k, shapes.slice(0, 6), box, 64)) {
        k.photo(x, y, w, h, { frame: "keyline" });
      }
    }
  },
};

export const arches: GridDesign = {
  id: "grid-arches",
  name: "Arches",
  mood: "Sculptural arched photo windows",
  palette: "grape",
  backdrop: "linen",
  film: "fujifilm_pro_400h",
  fonts: ["italiana", "newsreader-italic"],
  frame: "arch",
  titles: ["Sunlit rooms", "Colonnade", "Quiet hours"],
  remarks: ["Selected"],
  draw: (k, shapes) => {
    const rows = k.H / TILE;
    const foot = footOf(k) * 0.65;
    const pad = 160;
    const gap = 84;
    const usableW = W - 2 * pad;
    const usableH = k.H - 2 * pad - foot;

    if (shapes.length === 1) {
      const w = Math.min(usableW * 0.72, usableH * 0.78);
      const h = Math.min(usableH, w * 1.28);
      k.photo((W - w) / 2, pad + (usableH - h) / 2, w, h, { frame: "arch" });
    } else if (shapes.length > 1) {
      const cols = shapes.length === 2 ? 2 : 3;
      const gridRows = Math.min(rows, Math.ceil(shapes.length / cols));
      const count = Math.min(shapes.length, cols * gridRows);
      const cellW = (usableW - gap * (cols - 1)) / cols;
      const cellH = (usableH - gap * (gridRows - 1)) / gridRows;

      for (let i = 0; i < count; i++) {
        const col = i % cols;
        const row = Math.floor(i / cols);
        k.photo(pad + col * (cellW + gap), pad + row * (cellH + gap), cellW, cellH, {
          frame: (row + col) % 2 === 0 ? "arch" : "oval",
        });
      }
    }

    if (foot) {
      k.mark("line", pad, k.H - foot - 30, usableW, 3, { color: "soft" });
      k.title(pad, k.H - 130, 1800, {
        font: "italiana",
        size: 240,
        leading: 0.95,
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, W - pad - 960, k.H - 150, 960, {
        font: "newsreader-italic",
        size: 86,
        align: "right",
        anchor: "bottom",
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
    const activeRows = total === 0 ? 1 : Math.min(rows, total);
    const stripH = 1040;
    const innerH = stripH * 0.72;
    const inset = stripH * 0.14;
    const yOffset = ((rows - activeRows) * TILE) / 2;

    // Distribute photos evenly across active strips so no strip is ever left empty.
    const counts = Array.from(
      { length: activeRows },
      (_, row) => Math.floor(total / activeRows) + (row < total % activeRows ? 1 : 0),
    );
    const slots: { x: number; top: number; frameW: number; index: number }[] = [];
    let placed = 0;

    // 1. All structural film strips first so layout replacements stay above them.
    for (let row = 0; row < activeRows; row++) {
      const top = yOffset + row * TILE + (TILE - stripH) / 2;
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

    // 3. Labels and red-pencil selection circle above the photos.
    const focus = slots.length > 0 ? Math.min(slots.length - 1, Math.floor(counts[0]! / 2)) : -1;

    for (const { x, top, frameW, index } of slots) {
      k.text(`${k.number(index)}A`, x, top + stripH + 26, Math.min(frameW, 300), {
        font: "mono",
        size: 56,
        lines: 1,
        color: "ink",
      });

      if (index === focus) {
        k.mark("circle", x - 30, top + inset - 36, frameW + 60, innerH + 72, {
          color: "accent",
          rot: -3,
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
  fonts: ["pinyon", "newsreader-italic"],
  frame: "stamp",
  titles: ["Par avion", "Air mail", "Postage paid"],
  remarks: ["Greetings"],
  draw: (k, shapes) => {
    const foot = footOf(k) * 0.72;
    const box = { x: 180, y: 180, w: W - 360, h: k.H - 360 - foot };

    for (const { x, y, w, h } of framesIn(k, shapes, box, 95)) {
      k.photo(x, y, w, h, { frame: "stamp", shadow: true, rot: tilt(k, 2.5) });
    }

    if (foot) {
      // Reserve separate horizontal bands: title (180..1580), postmark (1640..2080), date (2160..3060).
      k.title(180, k.H - 120, 1400, {
        font: "pinyon",
        size: 310,
        leading: 0.95,
        lines: 1,
        color: "accent",
        anchor: "bottom",
      });
      k.mark("postmark", 1640, k.H - 330, 440, 200, { color: "ink", rot: -5 });
      k.text(k.words.when, 2160, k.H - 150, 900, {
        font: "newsreader-italic",
        size: 86,
        align: "right",
        anchor: "bottom",
        lines: 1,
      });
    }
  },
};
