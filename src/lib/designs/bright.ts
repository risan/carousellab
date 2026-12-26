import { spread, type Design } from "./kit";

/** Playful designs with shapes that run over all slides. */

const round = { frame: "round" } as const;

export const ribbon: Design = {
  id: "ribbon",
  name: "Ribbon",
  mood: "One ribbon through every slide",
  palette: "sorbet",
  backdrop: "ribbon",
  film: "kodak_gold_200",
  fonts: ["shrikhand", "hanken-bold"],
  frame: "round",
  titles: ["Sweet spot", "Best day ever", "Sugar rush", "Oh, hello"],
  remarks: ["Yes", "This!", "More"],
  covers: [
    spread(2, 2, (k) => {
      k.photo(90, k.H * 0.09, 760, k.H * 0.52, { ...round, rot: -3 });
      k.photo(1090, k.H * 0.3, 900, k.H * 0.58, { ...round, rot: 2 });
      k.title(70, k.H * 0.65, 960, { font: "shrikhand", size: 190, leading: 0.92, rot: -3 });
      k.text(k.words.when, 1180, k.H * 0.15, 760, { font: "hanken-bold", size: 40 });
    }),
    spread(1, 1, (k) => {
      k.photo(120, k.H * 0.08, 840, k.H * 0.58, { ...round, rot: -2.5 });
      k.title(60, k.H * 0.69, 960, {
        font: "shrikhand",
        size: 170,
        leading: 0.92,
        align: "center",
        rot: -2.5,
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(110, k.H * 0.13, 860, k.H * 0.74, { ...round, rot: 2 });
    }),
    spread(2, 1, (k) => {
      k.photo(260, k.H * 0.17, 1640, k.H * 0.66, { ...round, rot: -1.5 });
    }),
    spread(1, 2, (k) => {
      k.photo(80, k.H * 0.07, 680, k.H * 0.46, { ...round, rot: -3 });
      k.photo(370, k.H * 0.49, 640, k.H * 0.43, { ...round, rot: 3 });
      k.mark("heart", 830, k.H * 0.2, 150, 140, { rot: 12, color: "ink" });
    }),
    spread(2, 3, (k) => {
      k.photo(90, k.H * 0.12, 580, k.H * 0.54, { ...round, rot: -3 });
      k.photo(720, k.H * 0.34, 760, k.H * 0.48, { ...round, rot: 2 });
      k.photo(1530, k.H * 0.12, 540, k.H * 0.52, { ...round, rot: -2 });
      k.mark("flower", 240, k.H * 0.75, 210, 210, { color: "ink" });
      k.mark("sparkle", 1720, k.H * 0.74, 190, 190, { color: "ink" });
    }),
    spread(1, 4, (k) => {
      for (const [x, y, rot] of [
        [70, 0.08, -2],
        [560, 0.1, 2],
        [70, 0.5, 2],
        [560, 0.52, -2],
      ] as const) {
        k.photo(x, k.H * y, 450, k.H * 0.39, { ...round, rot });
      }
    }),
  ],
};

export const riviera: Design = {
  id: "riviera",
  name: "Riviera",
  mood: "Arches, sun and sea",
  palette: "lido",
  backdrop: "waves",
  film: "fujifilm_pro_400h",
  fonts: ["yeseva", "newsreader-italic"],
  frame: "arch",
  titles: ["By the water", "Two weeks of sun", "La dolce vita", "Salt and lemons"],
  remarks: ["Before lunch", "After a swim", "Almost evening", "Open windows"],
  covers: [
    spread(1, 1, (k) => {
      k.mark("disc", 620, k.H * 0.06, 380, 380);
      k.photo(170, k.H * 0.14, 740, k.H * 0.56, { frame: "arch" });
      k.title(60, k.H * 0.735, 960, {
        font: "yeseva",
        size: 126,
        align: "center",
        lines: 2,
        leading: 0.98,
      });
    }),
    spread(2, 3, (k) => {
      k.mark("disc", 1330, k.H * 0.07, 420, 420);
      k.title(80, k.H * 0.09, 900, { font: "yeseva", size: 150, leading: 0.96 });
      k.photo(90, k.H * 0.36, 420, k.H * 0.52, { frame: "arch" });
      k.photo(600, k.H * 0.36, 960, k.H * 0.52, { frame: "arch" });
      k.photo(1650, k.H * 0.36, 420, k.H * 0.52, { frame: "arch" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(150, k.H * 0.1, 780, k.H * 0.7, { frame: "arch" });
      k.text(k.caption(i), 90, k.H * 0.835, 900, { font: "yeseva", size: 52, align: "center" });
    }),
    spread(2, 1, (k) => {
      k.photo(200, k.H * 0.13, 1760, k.H * 0.74, { frame: "arch" });
    }),
    spread(1, 2, (k) => {
      k.photo(80, k.H * 0.12, 430, k.H * 0.6, { frame: "arch" });
      k.photo(570, k.H * 0.28, 430, k.H * 0.6, { frame: "arch" });
      k.mark("sun", 680, k.H * 0.07, 220, 220);
    }),
    spread(2, 3, (k) => {
      k.photo(90, k.H * 0.13, 560, k.H * 0.68, { frame: "arch" });
      k.photo(740, k.H * 0.24, 680, k.H * 0.5, { frame: "oval" });
      k.photo(1510, k.H * 0.13, 560, k.H * 0.68, { frame: "arch" });
    }),
    spread(1, 4, (k) => {
      for (const [x, y] of [
        [90, 0.08],
        [560, 0.08],
        [90, 0.51],
        [560, 0.51],
      ] as const) {
        k.photo(x, k.H * y, 430, k.H * 0.4, { frame: "arch" });
      }
    }),
  ],
};

const thin = { font: "italiana", leading: 1 } as const;

export const afterglow: Design = {
  id: "afterglow",
  name: "Afterglow",
  mood: "Light that moves from slide to slide",
  palette: "grape",
  backdrop: "glow",
  film: "cinestill_800t",
  fonts: ["italiana", "hanken"],
  frame: "none",
  titles: ["After dark", "Almost summer", "Late light", "In between"],
  remarks: ["Still awake", "Last light", "Nearly there", "Stay a while"],
  covers: [
    spread(2, 1, (k) => {
      k.photo(420, k.H * 0.2, 1320, k.H * 0.56);
      k.title(80, k.H * 0.785, 1500, { ...thin, size: 190, lines: 1 });
      k.text(k.words.when, 80, k.H * 0.2, 300, { size: 38 });
    }),
    spread(1, 1, (k) => {
      k.photo(160, k.H * 0.1, 760, k.H * 0.6);
      k.title(60, k.H * 0.745, 960, { ...thin, size: 160, lines: 1, align: "center" });
      k.text(k.words.when, 60, k.H * 0.875, 960, { size: 36, align: "center" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(110, k.H * 0.1, 860, k.H * 0.8);
    }),
    spread(2, 1, (k) => {
      const i = k.photo(180, k.H * 0.16, 1800, k.H * 0.64);
      k.text(k.caption(i), 180, k.H * 0.83, 700, { ...thin, size: 58 });
    }),
    spread(1, 2, (k) => {
      k.photo(110, k.H * 0.09, 860, k.H * 0.39);
      k.photo(110, k.H * 0.52, 860, k.H * 0.39);
    }),
    spread(2, 3, (k) => {
      const i = k.photo(110, k.H * 0.1, 500, k.H * 0.5);
      k.photo(680, k.H * 0.28, 800, k.H * 0.62);
      k.photo(1550, k.H * 0.1, 500, k.H * 0.5);
      k.text(k.caption(i), 110, k.H * 0.63, 500, { ...thin, size: 58 });
    }),
    spread(1, 4, (k) => {
      for (const [x, y] of [
        [110, 0.1],
        [555, 0.1],
        [110, 0.516],
        [555, 0.516],
      ] as const) {
        k.photo(x, k.H * y, 415, k.H * 0.384);
      }
    }),
  ],
};
