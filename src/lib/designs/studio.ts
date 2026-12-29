import { spread, type Design, type Kit } from "./kit";

/** Curated studio designs: architectural arches, indie zines, fashion lookbooks, botanical journals, and Swiss grids. */

const italic = { font: "newsreader-italic", size: 38, leading: 1.2 } as const;
const mono = { font: "mono", size: 32, leading: 1.25 } as const;
const sans = { font: "hanken", size: 32, leading: 1.25 } as const;

export const atelier: Design = {
  id: "atelier",
  name: "Atelier",
  mood: "Arched windows and fine hairlines",
  palette: "cocoa",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["italiana", "newsreader-italic"],
  frame: "arch",
  titles: ["Atelier", "Quiet hours", "Sunlit rooms", "Slow afternoon"],
  remarks: ["Morning light", "Still life", "Study", "Afternoon", "Archive"],
  covers: [
    spread(2, 2, (k) => {
      k.photo(100, k.H * 0.11, 660, k.H * 0.56, { frame: "arch" });
      // Generously bridge the oval across the fold between slide 1 and slide 2.
      k.photo(850, k.H * 0.16, 1140, k.H * 0.54, { frame: "oval" });
      k.title(84, k.H * 0.91, 1420, {
        font: "italiana",
        size: Math.min(170, k.H * 0.125),
        leading: 0.95,
        lines: 1,
        anchor: "bottom",
      });
      k.mark("sparkle", 784, k.H * 0.11, 68, 68);
      k.text(k.words.when, 1560, k.H * 0.895, 520, {
        ...italic,
        align: "right",
        anchor: "bottom",
      });
    }),
    spread(1, 1, (k) => {
      k.photo(180, k.H * 0.12, 720, k.H * 0.58, { frame: "arch" });
      k.title(72, k.H * 0.84, 936, {
        font: "italiana",
        size: Math.min(150, k.H * 0.12),
        align: "center",
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, 72, k.H - 68, 936, { ...italic, align: "center", anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(160, k.H * 0.11, 760, k.H * 0.68, { frame: "arch" });
      k.text(k.words.when, 160, k.H * 0.855, 320, { ...mono, color: "accent" });
      k.text(k.caption(i), 500, k.H * 0.85, 420, { ...italic, align: "right" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(160, k.H * 0.14, 1840, k.H * 0.66, { frame: "round" });
      k.text(k.caption(i), 160, k.H * 0.845, 760, italic);
      k.text(k.words.when, 1440, k.H * 0.85, 560, { ...mono, color: "accent", align: "right" });
    }),
    spread(1, 2, (k) => {
      const a = k.photo(72, k.H * 0.1, 456, k.H * 0.66, { frame: "arch" });
      const b = k.photo(552, k.H * 0.18, 456, k.H * 0.66, { frame: "arch" });
      k.text(k.caption(a), 72, k.H * 0.79, 456, italic);
      k.text(k.caption(b), 552, k.H * 0.11, 456, { ...italic, align: "right" });
    }),
    spread(2, 3, (k) => {
      const first = k.photo(90, k.H * 0.14, 540, k.H * 0.66, { frame: "arch" });
      k.photo(720, k.H * 0.2, 720, k.H * 0.56, { frame: "oval" });
      const third = k.photo(1530, k.H * 0.14, 540, k.H * 0.66, { frame: "arch" });
      k.mark("sparkle", 664, k.H * 0.11, 64, 64);
      // Keep captions strictly inside slides 1 and 2, never crossing the center fold.
      k.text(k.caption(first), 90, k.H * 0.835, 540, italic);
      k.text(k.caption(third), 1530, k.H * 0.835, 540, { ...italic, align: "right" });
    }),
    spread(1, 4, (k) => {
      const [w, h] = [444, k.H * 0.36];

      for (const [n, [x, y]] of (
        [
          [84, k.H * 0.09],
          [552, k.H * 0.09],
          [84, k.H * 0.52],
          [552, k.H * 0.52],
        ] as const
      ).entries()) {
        k.photo(x, y, w, h, { frame: n % 2 === 0 ? "arch" : "round" });
      }
    }),
  ],
};

export const zine: Design = {
  id: "zine",
  name: "Zine",
  mood: "Torn prints and cut-and-paste collage",
  palette: "marigold",
  backdrop: "paper",
  film: "kodak_ektar_100",
  fonts: ["syne", "mono"],
  frame: "torn",
  titles: ["Issue 01", "Cut & paste", "Overprint", "Rough draft"],
  remarks: ["Side A", "Proof", "Edition", "B-side", "Notes"],
  covers: [
    spread(2, 2, (k) => {
      k.photo(100, k.H * 0.24, 860, k.H * 0.6, { frame: "torn", shadow: true, rot: -1.8 });
      k.photo(1160, k.H * 0.13, 820, k.H * 0.58, { frame: "torn", shadow: true, rot: 2 });
      k.mark("tape", 118, k.H * 0.22, 180, 48, { color: "#f3e7d3", rot: -34 });
      k.mark("tape", 1810, k.H * 0.12, 180, 48, { color: "#f3e7d3", rot: 32 });
      k.title(72, k.H * 0.06, 1020, {
        font: "syne",
        size: Math.min(182, k.H * 0.14),
        leading: 0.92,
        tracking: -0.03,
        lines: 1,
      });
      k.mark("line", 1160, k.H * 0.83, 820, 4, { color: "ink" });
      k.text(k.words.when, 1160, k.H * 0.865, 820, { ...mono, caps: true });
    }),
    spread(1, 1, (k) => {
      k.photo(110, k.H * 0.34, 860, k.H * 0.5, { frame: "torn", shadow: true, rot: -1.5 });
      k.mark("tape", 120, k.H * 0.32, 180, 48, { color: "#f3e7d3", rot: -32 });
      k.title(72, k.H * 0.05, 936, {
        font: "syne",
        size: Math.min(116, k.H * 0.098),
        leading: 0.94,
        tracking: -0.03,
        lines: 2,
      });
      k.text(k.words.when, 72, k.H - 54, 936, {
        ...mono,
        caps: true,
        align: "center",
        anchor: "bottom",
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.mark("scrap", 72, k.H * 0.52, 540, k.H * 0.36, { color: "soft", rot: -1.5 });
      const i = k.photo(110, k.H * 0.09, 860, k.H * 0.67, {
        frame: "torn",
        shadow: true,
        rot: 1.2,
      });
      k.mark("tape", 450, k.H * 0.068, 190, 52, { color: "#f3e7d3", rot: -3 });
      k.text(k.remark(i), 110, k.H * 0.82, 860, { ...mono, caps: true });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(160, k.H * 0.12, 1840, k.H * 0.66, {
        frame: "torn",
        shadow: true,
        rot: -0.8,
      });
      k.mark("burst", 1860, k.H * 0.07, 150, 150, { color: "accent" });
      k.text(k.caption(i), 160, k.H * 0.84, 1000, { ...mono, caps: true });
    }),
    spread(1, 2, (k) => {
      // Clean non-colliding staggered stack with margin for zine note.
      k.photo(72, k.H * 0.07, 740, k.H * 0.4, { frame: "torn", shadow: true, rot: -1.8 });
      const b = k.photo(268, k.H * 0.52, 740, k.H * 0.4, { frame: "torn", shadow: true, rot: 1.6 });
      k.mark("tape", 560, k.H * 0.495, 175, 48, { color: "#f3e7d3", rot: 3 });
      k.text(k.remark(b), 72, k.H * 0.88, 180, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(2, 3, (k) => {
      k.photo(72, k.H * 0.09, 910, k.H * 0.58, { frame: "torn", shadow: true, rot: -1.5 });
      k.photo(1152, k.H * 0.08, 430, k.H * 0.52, { frame: "torn", shadow: true, rot: 1.5 });
      k.photo(1624, k.H * 0.24, 464, k.H * 0.54, { frame: "torn", shadow: true, rot: -1.6 });
      k.mark("tape", 80, k.H * 0.075, 170, 44, { color: "#f3e7d3", rot: -28 });
      k.text(k.words.when, 72, k.H * 0.86, 540, { ...mono, caps: true, anchor: "bottom" });
      k.text(k.remark(), 1152, k.H * 0.84, 450, {
        font: "syne",
        size: 64,
        leading: 1,
        anchor: "bottom",
      });
    }),
    spread(1, 4, (k) => {
      const [w, h] = [450, k.H * 0.39];

      for (const [x, y, rot] of [
        [72, k.H * 0.07, -1.5],
        [558, k.H * 0.09, 1.5],
        [76, k.H * 0.51, 1.5],
        [554, k.H * 0.52, -1.5],
      ] as const) {
        k.photo(x, y, w, h, { frame: "torn", shadow: true, rot });
      }
    }),
  ],
};

function lookbookBar(k: Kit, slide: number, color: "ink" | "#ffffff" = "ink"): void {
  const num = String(k.before.slides + slide + 1).padStart(2, "0");
  const x = slide * 1080 + 72;
  k.text(`LOOK ${num}`, x, k.H - 52, 420, {
    ...sans,
    size: 28,
    caps: true,
    tracking: 0.14,
    anchor: "bottom",
    color,
  });
  k.text(k.words.when, x + 460, k.H - 52, 476, {
    ...sans,
    size: 28,
    caps: true,
    tracking: 0.12,
    align: "right",
    anchor: "bottom",
    color,
  });
}

export const runway: Design = {
  id: "runway",
  name: "Runway",
  mood: "Asymmetric fashion lookbook",
  palette: "grape",
  backdrop: "plain",
  film: "fujifilm_pro_400h",
  fonts: ["gloock", "hanken"],
  frame: "keyline",
  titles: ["Collection", "Lookbook", "Autumn edit", "Private view"],
  remarks: ["Silhouette", "Edition", "Tailored", "Editorial", "Evening"],
  covers: [
    spread(2, 2, (k) => {
      k.mark("block", 1080, 0, 1080, k.H, { color: "soft" });
      k.photo(72, k.H * 0.25, 936, k.H * 0.6, { frame: "keyline" });
      k.photo(1210, k.H * 0.11, 798, k.H * 0.74, { frame: "keyline" });
      k.title(72, 74, 1000, {
        font: "gloock",
        size: Math.min(180, k.H * 0.135),
        leading: 0.94,
        lines: 1,
      });
      lookbookBar(k, 0);
      lookbookBar(k, 1);
    }),
    spread(1, 1, (k) => {
      k.photo(72, 72, 936, k.H * 0.58, { frame: "keyline" });
      k.title(72, k.H - 116, 936, {
        font: "gloock",
        size: Math.min(118, k.H * 0.1),
        leading: 0.95,
        lines: 2,
        anchor: "bottom",
      });
      lookbookBar(k, 0);
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(96, k.H * 0.11, 888, k.H * 0.74, { frame: "keyline" });
      lookbookBar(k, 0);
    }),
    spread(2, 1, (k) => {
      k.photo(0, 0, 2160, k.H, { scrim: "bottom" });
      lookbookBar(k, 0, "#ffffff");
      lookbookBar(k, 1, "#ffffff");
    }),
    spread(2, 2, (k) => {
      k.mark("block", 0, 0, 1080, k.H, { color: "soft" });
      const a = k.photo(72, k.H * 0.11, 560, k.H * 0.68, { frame: "keyline" });
      // Bridge the wide lookbook frame generously from slide 1 across slide 2 with matching keyline.
      k.photo(720, k.H * 0.11, 1368, k.H * 0.74, { frame: "keyline" });
      k.text(k.remark(a), 72, k.H * 0.835, 560, { font: "gloock", size: 60, lines: 1 });
      lookbookBar(k, 1);
    }),
    spread(1, 2, (k) => {
      k.photo(72, k.H * 0.11, 456, k.H * 0.74, { frame: "keyline" });
      k.photo(552, k.H * 0.11, 456, k.H * 0.74, { frame: "keyline" });
      lookbookBar(k, 0);
    }),
    spread(1, 4, (k) => {
      const top = k.H * 0.11;
      const [w, h] = [456, (k.H * 0.74 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(72 + (n % 2) * (w + 24), top + Math.floor(n / 2) * (h + 24), w, h, {
          frame: "keyline",
        });
      }

      lookbookBar(k, 0);
    }),
  ],
};

const journalTitle = { font: "instrument-italic", leading: 0.96, tracking: -0.02 } as const;

export const daybook: Design = {
  id: "daybook",
  name: "Daybook",
  mood: "Matted journal pages and serif notes",
  palette: "mint",
  backdrop: "paper",
  film: "kodak_gold_200",
  fonts: ["instrument-italic", "newsreader-italic"],
  frame: "mat",
  titles: ["Field notes", "Sunday pages", "Warm days", "Collected"],
  remarks: ["morning walk", "kept this", "by the window", "quiet hour", "afternoon"],
  covers: [
    spread(2, 1, (k) => {
      // Calm upright editorial journal cover — structurally distinct from Zine.
      k.photo(720, k.H * 0.1, 1340, k.H * 0.76, { frame: "mat", shadow: true });
      k.title(84, k.H * 0.24, 580, {
        ...journalTitle,
        size: Math.min(148, k.H * 0.12),
        lines: 2,
      });
      k.mark("line", 84, k.H * 0.56, 360, 2, { color: "ink" });
      k.text(k.words.when, 84, k.H * 0.6, 520, italic);
    }),
    spread(1, 1, (k) => {
      k.photo(140, k.H * 0.1, 800, k.H * 0.6, { frame: "mat", shadow: true });
      k.title(80, k.H * 0.84, 920, {
        ...journalTitle,
        size: Math.min(138, k.H * 0.115),
        align: "center",
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, 80, k.H * 0.915, 920, { ...italic, align: "center", anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(120, k.H * 0.1, 840, k.H * 0.68, { frame: "mat", shadow: true });
      k.text(k.caption(i), 120, k.H * 0.85, 840, { ...italic, align: "center" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(180, k.H * 0.14, 1800, k.H * 0.64, { frame: "mat", shadow: true });
      k.text(k.caption(i), 180, k.H * 0.85, 960, italic);
      k.text(k.words.when, 1380, k.H * 0.85, 600, { ...italic, align: "right" });
    }),
    spread(1, 2, (k) => {
      const a = k.photo(84, k.H * 0.1, 444, k.H * 0.68, { frame: "mat", shadow: true });
      k.photo(552, k.H * 0.1, 444, k.H * 0.68, { frame: "mat", shadow: true });
      k.text(k.caption(a), 84, k.H * 0.85, 912, { ...italic, align: "center" });
    }),
    spread(2, 3, (k) => {
      const a = k.photo(84, k.H * 0.1, 660, k.H * 0.68, { frame: "mat", shadow: true });
      k.photo(780, k.H * 0.1, 660, k.H * 0.68, { frame: "mat", shadow: true });
      const c = k.photo(1476, k.H * 0.1, 520, k.H * 0.68, { frame: "mat", shadow: true });
      k.text(k.caption(a), 84, k.H * 0.85, 660, italic);
      k.text(k.caption(c), 1476, k.H * 0.85, 520, { ...italic, align: "right" });
    }),
    spread(1, 4, (k) => {
      const [w, h] = [444, k.H * 0.39];

      for (const [x, y] of [
        [84, k.H * 0.08],
        [552, k.H * 0.08],
        [84, k.H * 0.51],
        [552, k.H * 0.51],
      ] as const) {
        k.photo(x, y, w, h, { frame: "mat", shadow: true });
      }
    }),
  ],
};

function swissHead(k: Kit, slides: number, tag: string): void {
  const w = slides * 1080 - 120;
  k.text(tag, 60, 48, 500, { ...mono, caps: true, color: "ink" });
  k.text(k.words.when, slides * 1080 - 560, 48, 500, {
    ...mono,
    caps: true,
    color: "ink",
    align: "right",
  });
  k.mark("line", 60, 102, w, 3, { color: "ink" });
}

export const chronicle: Design = {
  id: "chronicle",
  name: "Chronicle",
  mood: "Swiss grid and wide grotesque",
  palette: "lido",
  backdrop: "plain",
  film: "kodak_kodachrome_64",
  fonts: ["archivo", "mono"],
  frame: "none",
  titles: ["CHRONICLE", "DISPATCH", "ARCHIVE", "FIELD LOG"],
  remarks: ["SERIES A", "CATALOGUE", "RECORD", "PLATE", "ENTRY"],
  covers: [
    spread(2, 1, (k) => {
      swissHead(k, 2, "NO. 01");
      k.title(60, 126, 2040, {
        font: "archivo",
        size: Math.min(198, k.H * 0.155),
        leading: 0.92,
        tracking: -0.03,
        caps: true,
        lines: 1,
      });
      k.mark("line", 60, k.H * 0.285, 2040, 3, { color: "ink" });
      k.photo(60, k.H * 0.31, 2040, k.H - 118 - k.H * 0.31);
    }),
    spread(1, 1, (k) => {
      swissHead(k, 1, "NO. 01");
      k.title(60, 126, 960, {
        font: "archivo",
        size: Math.min(112, k.H * 0.095),
        leading: 0.94,
        tracking: -0.03,
        caps: true,
        lines: 2,
      });
      const photoTop = Math.round(Math.max(k.H * 0.34, 126 + Math.min(112, k.H * 0.095) * 2 + 24));
      k.photo(60, photoTop, 960, k.H - 118 - photoTop);
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(60, 134, 960, k.H - 252);
      swissHead(k, 1, `FIG. ${k.number(i)}`);
      k.text(k.caption(i), 60, k.H - 48, 960, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(60, 134, 2040, k.H - 252);
      swissHead(k, 2, `FIG. ${k.number(i)}`);
      k.text(k.caption(i), 60, k.H - 48, 1200, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(2, 2, (k) => {
      swissHead(k, 2, `FIGS. ${k.number(0)}–${k.number(1)}`);
      k.photo(60, 134, 1340, k.H - 252);
      const b = k.photo(1424, 134, 676, k.H * 0.56);
      k.text(k.remark(0), 1424, k.H * 0.72, 676, {
        font: "archivo",
        size: 62,
        caps: true,
        leading: 1,
        lines: 2,
      });
      k.text(k.caption(b), 1424, k.H - 48, 676, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(1, 2, (k) => {
      swissHead(k, 1, `FIGS. ${k.number(0)}–${k.number(1)}`);
      const h = (k.H - 252 - 24) / 2;
      k.photo(60, 134, 960, h);
      k.photo(60, 134 + h + 24, 960, h);
    }),
    spread(1, 4, (k) => {
      swissHead(k, 1, `SHEET ${k.number(0)}`);
      const [w, h] = [468, (k.H - 252 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(60 + (n % 2) * (w + 24), 134 + Math.floor(n / 2) * (h + 24), w, h);
      }
    }),
  ],
};

function plateBar(
  k: Kit,
  x: number,
  w: number,
  plate: string,
  note: Parameters<Kit["text"]>[0],
): void {
  k.text(plate, x, k.H - 52, 240, {
    ...mono,
    size: 28,
    caps: true,
    color: "accent",
    anchor: "bottom",
  });
  k.text(note, x + 260, k.H - 52, w - 260, {
    ...italic,
    size: 34,
    align: "right",
    anchor: "bottom",
  });
}

export const monograph: Design = {
  id: "monograph",
  name: "Monograph",
  mood: "Museum exhibition catalogue",
  palette: "plaster",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["bodoni", "hanken"],
  frame: "none",
  titles: ["Monograph", "Collected", "Selected works", "Catalogue"],
  remarks: ["Exhibition", "Plate study", "Archive", "Gallery II", "Edition"],
  covers: [
    spread(2, 2, (k) => {
      k.text(k.remark(), 72, 72, 540, { ...sans, size: 28, caps: true, tracking: 0.14 });
      k.mark("line", 72, 118, 160, 3, { color: "accent" });
      k.title(72, 148, 560, {
        font: "bodoni",
        size: Math.min(148, k.H * 0.115),
        leading: 0.94,
        lines: 2,
      });
      k.text(k.words.when, 72, k.H - 56, 540, {
        ...mono,
        size: 28,
        caps: true,
        anchor: "bottom",
      });
      // Tall hero plate bridges subtly across the fold into slide 2 beside an elevated companion print.
      k.photo(680, k.H * 0.1, 700, k.H * 0.78);
      const b = k.photo(1440, k.H * 0.16, 568, k.H * 0.56);
      plateBar(k, 1440, 568, `PL. ${k.number(b)}`, k.caption(b));
    }),
    spread(1, 1, (k) => {
      k.text(k.remark(), 72, 64, 936, { ...sans, size: 28, caps: true, tracking: 0.14 });
      k.mark("line", 72, 108, 160, 3, { color: "accent" });
      k.title(72, 132, 936, {
        font: "bodoni",
        size: Math.min(132, k.H * 0.11),
        leading: 0.94,
        lines: 1,
      });
      k.photo(72, k.H * 0.28, 936, k.H * 0.58);
      k.text(k.words.when, 72, k.H - 52, 936, {
        ...mono,
        size: 28,
        caps: true,
        align: "right",
        anchor: "bottom",
      });
    }),
  ],
  spreads: [
    spread(2, 2, (k) => {
      const a = k.photo(72, k.H * 0.1, 1360, k.H * 0.74);
      const b = k.photo(1492, k.H * 0.16, 516, k.H * 0.56);
      plateBar(k, 72, 1360, `PL. ${k.number(a)}`, k.caption(a));
      k.text(`PL. ${k.number(b)}`, 1492, k.H * 0.75, 516, {
        ...mono,
        size: 28,
        caps: true,
        color: "accent",
      });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(140, k.H * 0.12, 1880, k.H * 0.7);
      plateBar(k, 140, 1880, `PL. ${k.number(i)}`, k.caption(i));
    }),
    spread(1, 1, (k) => {
      const i = k.photo(112, k.H * 0.1, 856, k.H * 0.72);
      plateBar(k, 112, 856, `PL. ${k.number(i)}`, k.caption(i));
    }),
    spread(1, 2, (k) => {
      const a = k.photo(72, k.H * 0.1, 540, k.H * 0.74);
      const b = k.photo(648, k.H * 0.18, 360, k.H * 0.48);
      k.text(`PL. ${k.number(a)}`, 72, k.H - 52, 540, {
        ...mono,
        size: 28,
        caps: true,
        color: "accent",
        anchor: "bottom",
      });
      k.text(k.caption(b), 648, k.H * 0.7, 360, { ...italic, size: 34 });
    }),
    spread(1, 4, (k) => {
      const top = k.H * 0.1;
      const [w, h] = [454, (k.H * 0.74 - 28) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(72 + (n % 2) * (w + 28), top + Math.floor(n / 2) * (h + 28), w, h);
      }

      plateBar(k, 72, 936, `PL. ${k.number(0)}–${k.number(3)}`, k.words.when);
    }),
  ],
};

function cinemaScope(k: Kit): { y: number; h: number } {
  const h = Math.round(k.H * 0.56);

  return { y: Math.round((k.H - h) / 2), h };
}

function cinemaHud(k: Kit, slides: number, bandY: number, code: string): void {
  const w = slides * 1080;
  k.text("70MM SCOPE", 64, bandY - 36, 420, {
    ...mono,
    size: 26,
    caps: true,
    tracking: 0.14,
    color: "accent",
    anchor: "bottom",
  });
  k.text(code, w - 484, bandY - 36, 420, {
    ...mono,
    size: 26,
    caps: true,
    tracking: 0.14,
    align: "right",
    anchor: "bottom",
  });
}

export const cinema: Design = {
  id: "cinema",
  name: "Cinema",
  mood: "70mm widescreen panoramas",
  palette: "ink",
  backdrop: "plain",
  film: "cinestill_800t",
  fonts: ["instrument-italic", "mono"],
  frame: "none",
  titles: ["Night drive", "After hours", "Last reel", "Late light"],
  remarks: ["Act I", "Interior, night", "Golden hour", "Wide shot", "Final scene"],
  covers: [
    spread(2, 1, (k) => {
      const { y, h } = cinemaScope(k);
      k.photo(0, y, 2160, h);
      cinemaHud(k, 2, y, "24 FPS · 00:00:01");
      k.title(64, y + h + 34, 1400, {
        font: "instrument-italic",
        size: Math.min(96, (k.H - y - h) * 0.44),
        leading: 1,
        lines: 1,
      });
      k.text(k.words.when, 1520, y + h + 64, 576, {
        ...mono,
        size: 28,
        caps: true,
        align: "right",
      });
    }),
    spread(1, 1, (k) => {
      const { y, h } = cinemaScope(k);
      k.photo(0, y, 1080, h);
      cinemaHud(k, 1, y, "24 FPS");
      k.title(64, y + h + 34, 952, {
        font: "instrument-italic",
        size: Math.min(84, (k.H - y - h) * 0.42),
        align: "center",
        leading: 1,
        lines: 1,
      });
    }),
  ],
  spreads: [
    spread(2, 1, (k) => {
      const { y, h } = cinemaScope(k);
      const i = k.photo(0, y, 2160, h);
      cinemaHud(k, 2, y, `00:${String(k.before.slides).padStart(2, "0")}:24`);
      k.text(k.caption(i), 64, y + h + 44, 1100, { ...italic, size: 42 });
    }),
    spread(2, 2, (k) => {
      const { y, h } = cinemaScope(k);
      const a = k.photo(0, y, 1072, h);
      k.photo(1088, y, 1072, h);
      cinemaHud(k, 2, y, `00:${String(k.before.slides).padStart(2, "0")}:12`);
      k.text(k.caption(a), 64, y + h + 44, 960, { ...italic, size: 42 });
    }),
    spread(1, 1, (k) => {
      const { y, h } = cinemaScope(k);
      const i = k.photo(0, y, 1080, h);
      cinemaHud(k, 1, y, `00:${String(k.before.slides).padStart(2, "0")}:08`);
      k.text(k.caption(i), 64, y + h + 44, 952, { ...italic, size: 40, align: "center" });
    }),
    spread(1, 2, (k) => {
      const { y, h } = cinemaScope(k);
      k.photo(0, y, 534, h);
      k.photo(546, y, 534, h);
      cinemaHud(k, 1, y, `00:${String(k.before.slides).padStart(2, "0")}:18`);
    }),
    spread(1, 4, (k) => {
      const { y, h: bandH } = cinemaScope(k);
      const [w, h] = [534, Math.round((bandH - 12) / 2)];

      for (let n = 0; n < 4; n++) {
        k.photo((n % 2) * (w + 12), y + Math.floor(n / 2) * (h + 12), w, h);
      }

      cinemaHud(k, 1, y, `REEL ${k.number(0)}`);
    }),
  ],
};
