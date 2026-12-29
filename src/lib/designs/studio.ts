import { spread, type Design, type Kit } from "./kit";

/** Curated studio designs: architectural arches, indie riso zines, fashion lookbooks, botanical journals, and Swiss grids. */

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
  remarks: ["Plate I", "Study", "Morning light", "Still life", "Detail"],
  covers: [
    spread(2, 2, (k) => {
      k.mark("line", 72, 72, 2016, 2, { color: "soft" });
      k.photo(120, k.H * 0.11, 720, k.H * 0.58, { frame: "arch" });
      k.photo(1020, k.H * 0.17, 960, k.H * 0.52, { frame: "oval" });
      k.title(80, k.H * 0.915, 1460, {
        font: "italiana",
        size: Math.min(176, k.H * 0.13),
        leading: 0.95,
        lines: 1,
        anchor: "bottom",
      });
      k.mark("sparkle", 894, k.H * 0.14, 72, 72);
      k.text(k.words.when, 1560, k.H * 0.9, 520, {
        ...italic,
        align: "right",
        anchor: "bottom",
      });
      k.mark("line", 72, k.H - 64, 2016, 2, { color: "soft" });
    }),
    spread(1, 1, (k) => {
      k.mark("line", 72, 72, 936, 2, { color: "soft" });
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
      k.mark("line", 160, k.H * 0.83, 760, 2, { color: "soft" });
      k.text(`Pl. ${k.number(i)}`, 160, k.H * 0.855, 240, { ...mono, color: "accent" });
      k.text(k.caption(i), 420, k.H * 0.85, 500, { ...italic, align: "right" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(160, k.H * 0.14, 1840, k.H * 0.66, { frame: "round" });
      k.text(`Pl. ${k.number(i)}`, 160, k.H * 0.845, 300, { ...mono, color: "accent" });
      k.text(k.caption(i), 520, k.H * 0.84, 1480, { ...italic, align: "right" });
    }),
    spread(1, 2, (k) => {
      const a = k.photo(72, k.H * 0.1, 456, k.H * 0.66, { frame: "arch" });
      const b = k.photo(552, k.H * 0.18, 456, k.H * 0.66, { frame: "arch" });
      k.text(k.caption(a), 72, k.H * 0.79, 456, italic);
      k.text(k.caption(b), 552, k.H * 0.11, 456, { ...italic, align: "right" });
    }),
    spread(2, 3, (k) => {
      k.photo(90, k.H * 0.14, 540, k.H * 0.68, { frame: "arch" });
      const mid = k.photo(720, k.H * 0.2, 720, k.H * 0.56, { frame: "oval" });
      k.photo(1530, k.H * 0.14, 540, k.H * 0.68, { frame: "arch" });
      k.mark("sparkle", 1046, k.H * 0.08, 68, 68);
      k.text(k.caption(mid), 720, k.H * 0.81, 720, { ...italic, align: "center" });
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
  mood: "Torn prints and risograph collage",
  palette: "marigold",
  backdrop: "flecks",
  film: "kodak_ektar_100",
  fonts: ["syne", "mono"],
  frame: "torn",
  titles: ["Issue 01", "Cut & paste", "Overprint", "Rough draft"],
  remarks: ["Side A", "Proof", "Edition", "B-side", "Notes"],
  covers: [
    spread(2, 2, (k) => {
      k.mark("scrap", 840, k.H * 0.18, 620, k.H * 0.42, { color: "soft", rot: 2 });
      k.photo(120, k.H * 0.24, 920, k.H * 0.62, { frame: "torn", shadow: true, rot: -2 });
      k.photo(1140, k.H * 0.14, 820, k.H * 0.62, { frame: "torn", shadow: true, rot: 2.5 });
      k.mark("tape", 510, k.H * 0.21, 200, 56, { color: "accent", rot: -5 });
      k.mark("tape", 1470, k.H * 0.11, 200, 56, { color: "accent", rot: 4 });
      k.title(72, k.H * 0.05, 1960, {
        font: "syne",
        size: Math.min(188, k.H * 0.145),
        leading: 0.92,
        tracking: -0.03,
        lines: 1,
      });
      k.mark("checker", 1180, k.H * 0.84, 820, 62, { color: "ink" });
      k.text(k.words.when, 72, k.H - 54, 600, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(1, 1, (k) => {
      k.photo(110, k.H * 0.26, 860, k.H * 0.56, { frame: "torn", shadow: true, rot: -1.8 });
      k.mark("tape", 440, k.H * 0.23, 200, 56, { color: "accent", rot: -4 });
      k.title(72, k.H * 0.05, 936, {
        font: "syne",
        size: Math.min(156, k.H * 0.13),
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
      k.mark("scrap", 70, k.H * 0.56, 520, k.H * 0.34, { color: "soft", rot: -2 });
      const i = k.photo(110, k.H * 0.1, 860, k.H * 0.68, { frame: "torn", shadow: true, rot: 1.5 });
      k.mark("tape", 450, k.H * 0.075, 190, 54, { color: "accent", rot: -3 });
      k.text(`${k.number(i)} // ${k.remark(i)}`, 110, k.H * 0.84, 860, { ...mono, caps: true });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(180, k.H * 0.12, 1800, k.H * 0.66, {
        frame: "torn",
        shadow: true,
        rot: -1,
      });
      k.mark("burst", 1840, k.H * 0.08, 170, 170, { color: "accent" });
      k.text(k.caption(i), 180, k.H * 0.84, 1000, { ...mono, caps: true });
    }),
    spread(1, 2, (k) => {
      k.photo(72, k.H * 0.08, 720, k.H * 0.44, { frame: "torn", shadow: true, rot: -2.5 });
      const b = k.photo(290, k.H * 0.49, 710, k.H * 0.42, { frame: "torn", shadow: true, rot: 2 });
      k.mark("tape", 580, k.H * 0.46, 180, 52, { color: "accent", rot: 4 });
      k.text(k.number(b), 72, k.H * 0.78, 180, { font: "syne", size: 92, color: "accent" });
    }),
    spread(2, 3, (k) => {
      k.photo(72, k.H * 0.1, 680, k.H * 0.54, { frame: "torn", shadow: true, rot: -2 });
      k.photo(740, k.H * 0.34, 720, k.H * 0.52, { frame: "torn", shadow: true, rot: 2 });
      k.photo(1450, k.H * 0.09, 630, k.H * 0.54, { frame: "torn", shadow: true, rot: -2.5 });
      k.mark("checker", 80, k.H * 0.8, 560, 54, { color: "ink" });
      k.text(k.remark(), 1500, k.H * 0.76, 560, { font: "syne", size: 74, leading: 1 });
    }),
    spread(1, 4, (k) => {
      const [w, h] = [460, k.H * 0.4];

      for (const [x, y, rot] of [
        [68, k.H * 0.07, -2],
        [548, k.H * 0.09, 2],
        [72, k.H * 0.51, 2],
        [544, k.H * 0.52, -2],
      ] as const) {
        k.photo(x, y, w, h, { frame: "torn", shadow: true, rot });
      }
    }),
  ],
};

function lookbookBar(k: Kit, slide: number, label: string): void {
  const x = slide * 1080 + 72;
  k.text(label, x, k.H - 52, 420, {
    ...sans,
    size: 28,
    caps: true,
    tracking: 0.14,
    anchor: "bottom",
  });
  k.text(k.words.when, x + 460, k.H - 52, 476, {
    ...sans,
    size: 28,
    caps: true,
    tracking: 0.12,
    align: "right",
    anchor: "bottom",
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
  remarks: ["Silhouette", "Edition", "Tailored", "Monochrome", "Evening"],
  covers: [
    spread(2, 2, (k) => {
      k.mark("block", 1080, 0, 1080, k.H, { color: "soft" });
      k.photo(72, k.H * 0.24, 936, k.H * 0.62, { frame: "keyline" });
      k.photo(1240, k.H * 0.12, 768, k.H * 0.72);
      k.title(72, 62, 1680, {
        font: "gloock",
        size: Math.min(184, k.H * 0.14),
        leading: 0.94,
        lines: 1,
      });
      lookbookBar(k, 0, "Look 01");
      lookbookBar(k, 1, "Look 02");
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H, { scrim: "bottom" });
      k.title(72, k.H - 120, 936, {
        font: "gloock",
        size: Math.min(156, k.H * 0.13),
        leading: 0.95,
        anchor: "bottom",
        color: "#ffffff",
      });
      k.text(k.words.when, 72, k.H - 54, 936, {
        ...sans,
        size: 28,
        caps: true,
        tracking: 0.14,
        anchor: "bottom",
        color: "#ffffff",
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(96, k.H * 0.09, 888, k.H * 0.75, { frame: "keyline" });
      lookbookBar(k, 0, `Look ${k.number(i)}`);
    }),
    spread(2, 1, (k) => {
      const i = k.photo(0, 0, 2160, k.H, { scrim: "bottom" });
      k.text(`LOOK ${k.number(i)}`, 72, k.H - 56, 500, {
        ...sans,
        size: 30,
        tracking: 0.16,
        anchor: "bottom",
        color: "#ffffff",
      });
    }),
    spread(2, 2, (k) => {
      k.mark("block", 0, 0, 1080, k.H, { color: "soft" });
      const a = k.photo(72, k.H * 0.12, 620, k.H * 0.68, { frame: "keyline" });
      k.photo(820, k.H * 0.09, 1268, k.H * 0.76);
      k.text(k.remark(a), 72, k.H * 0.84, 620, { font: "gloock", size: 64, lines: 1 });
      lookbookBar(k, 1, `Look ${k.number(a)}`);
    }),
    spread(1, 2, (k) => {
      k.photo(72, k.H * 0.08, 456, k.H * 0.76, { frame: "keyline" });
      k.photo(552, k.H * 0.08, 456, k.H * 0.76, { frame: "keyline" });
      lookbookBar(k, 0, `Look ${k.number(0)}`);
    }),
    spread(1, 4, (k) => {
      const [w, h] = [456, (k.H - 180 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(72 + (n % 2) * (w + 24), 72 + Math.floor(n / 2) * (h + 24), w, h, {
          frame: "keyline",
        });
      }

      lookbookBar(k, 0, `Look ${k.number(0)}`);
    }),
  ],
};

const script = { font: "madi", leading: 1.05 } as const;

export const daybook: Design = {
  id: "daybook",
  name: "Daybook",
  mood: "Linen journal and botanical notes",
  palette: "mint",
  backdrop: "linen",
  film: "kodak_gold_200",
  fonts: ["madi", "newsreader-italic"],
  frame: "print",
  titles: ["Field notes", "Sunday pages", "Warm days", "Collected"],
  remarks: ["morning walk", "kept this", "by the window", "quiet hour", "afternoon"],
  covers: [
    spread(2, 2, (k) => {
      k.photo(110, k.H * 0.12, 820, k.H * 0.62, { frame: "print", shadow: true, rot: -1.8 });
      k.photo(1160, k.H * 0.22, 810, k.H * 0.56, { frame: "print", shadow: true, rot: 2 });
      k.mark("paperclip", 470, k.H * 0.06, 56, 146, { color: "ink", rot: -4 });
      k.mark("sprig", 980, k.H * 0.1, 160, 220, { color: "accent", rot: 12 });
      k.title(110, k.H * 0.9, 1140, {
        ...script,
        size: Math.min(168, k.H * 0.125),
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, 1340, k.H * 0.87, 620, { ...italic, align: "right", anchor: "bottom" });
    }),
    spread(1, 1, (k) => {
      k.photo(130, k.H * 0.12, 820, k.H * 0.58, { frame: "print", shadow: true, rot: -1.5 });
      k.mark("paperclip", 510, k.H * 0.06, 56, 146, { color: "ink", rot: -3 });
      k.title(80, k.H * 0.84, 920, {
        ...script,
        size: Math.min(154, k.H * 0.12),
        align: "center",
        lines: 1,
        anchor: "bottom",
      });
      k.text(k.words.when, 80, k.H * 0.91, 920, { ...italic, align: "center", anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(130, k.H * 0.12, 820, k.H * 0.64, {
        frame: "print",
        shadow: true,
        rot: 1.2,
      });
      k.text(k.caption(i), 140, k.H * 0.82, 800, { ...italic, align: "center" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(240, k.H * 0.14, 1680, k.H * 0.64, {
        frame: "print",
        shadow: true,
        rot: -1,
      });
      k.mark("postmark", 1620, k.H * 0.78, 340, 160, { color: "accent", rot: -6 });
      k.text(k.caption(i), 240, k.H * 0.84, 900, italic);
    }),
    spread(1, 2, (k) => {
      k.photo(88, k.H * 0.09, 680, k.H * 0.44, { frame: "print", shadow: true, rot: -2 });
      const b = k.photo(310, k.H * 0.48, 680, k.H * 0.43, { frame: "print", shadow: true, rot: 2 });
      k.mark("sprig", 104, k.H * 0.6, 150, 200, { color: "accent", rot: -10 });
      k.text(k.caption(b), 88, k.H * 0.89, 260, { ...italic, size: 34, anchor: "bottom" });
    }),
    spread(2, 3, (k) => {
      k.photo(88, k.H * 0.12, 620, k.H * 0.56, { frame: "print", shadow: true, rot: -2 });
      const mid = k.photo(760, k.H * 0.28, 640, k.H * 0.52, {
        frame: "print",
        shadow: true,
        rot: 1.5,
      });
      k.photo(1460, k.H * 0.1, 610, k.H * 0.54, { frame: "print", shadow: true, rot: -1.5 });
      k.mark("paperclip", 1740, k.H * 0.05, 52, 136, { color: "ink", rot: 4 });
      k.text(k.caption(mid), 1460, k.H * 0.74, 600, italic);
    }),
    spread(1, 4, (k) => {
      const [w, h] = [440, k.H * 0.39];

      for (const [x, y, rot] of [
        [76, k.H * 0.08, -1.5],
        [556, k.H * 0.09, 1.5],
        [80, k.H * 0.51, 1.5],
        [552, k.H * 0.52, -1.5],
      ] as const) {
        k.photo(x, y, w, h, { frame: "print", shadow: true, rot });
      }
    }),
  ],
};

function swissHead(k: Kit, slides: number, tag: string): void {
  const w = slides * 1080 - 120;
  k.text(tag, 60, 48, 500, { ...mono, caps: true, color: "accent" });
  k.text(k.words.when, slides * 1080 - 560, 48, 500, { ...mono, caps: true, align: "right" });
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
  remarks: ["SERIES A", "INDEX", "RECORD", "PLATE", "ENTRY"],
  covers: [
    spread(2, 1, (k) => {
      swissHead(k, 2, "NO. 01");
      k.title(60, 128, 2040, {
        font: "archivo",
        size: Math.min(204, k.H * 0.16),
        leading: 0.92,
        tracking: -0.03,
        caps: true,
        lines: 1,
      });
      k.mark("line", 60, k.H * 0.34, 2040, 3, { color: "ink" });
      k.photo(60, k.H * 0.37, 2040, k.H * 0.58);
    }),
    spread(1, 1, (k) => {
      swissHead(k, 1, "NO. 01");
      k.title(60, 128, 960, {
        font: "archivo",
        size: Math.min(138, k.H * 0.115),
        leading: 0.94,
        tracking: -0.03,
        caps: true,
        lines: 2,
      });
      k.photo(60, k.H * 0.38, 960, k.H * 0.57);
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(60, 134, 960, k.H - 224);
      swissHead(k, 1, `FIG. ${k.number(i)}`);
      k.text(k.caption(i), 60, k.H - 52, 960, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(60, 134, 2040, k.H - 224);
      swissHead(k, 2, `FIG. ${k.number(i)}`);
      k.text(k.caption(i), 60, k.H - 52, 1200, { ...mono, caps: true, anchor: "bottom" });
      k.mark("crosshair", 2020, k.H - 92, 68, 68, { color: "accent" });
    }),
    spread(2, 2, (k) => {
      swissHead(k, 2, `FIGS. ${k.number(0)}–${k.number(1)}`);
      k.photo(60, 134, 1340, k.H - 194);
      const b = k.photo(1424, 134, 676, k.H * 0.56);
      k.text(k.remark(0), 1424, k.H * 0.72, 676, {
        font: "archivo",
        size: 64,
        caps: true,
        leading: 1,
        lines: 2,
      });
      k.text(k.caption(b), 1424, k.H - 60, 676, { ...mono, caps: true, anchor: "bottom" });
    }),
    spread(1, 2, (k) => {
      swissHead(k, 1, `FIGS. ${k.number(0)}–${k.number(1)}`);
      const h = (k.H - 134 - 60 - 24) / 2;
      k.photo(60, 134, 960, h);
      k.photo(60, 134 + h + 24, 960, h);
    }),
    spread(1, 4, (k) => {
      swissHead(k, 1, `SHEET ${k.number(0)}`);
      const [w, h] = [468, (k.H - 134 - 60 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(60 + (n % 2) * (w + 24), 134 + Math.floor(n / 2) * (h + 24), w, h);
      }
    }),
  ],
};
