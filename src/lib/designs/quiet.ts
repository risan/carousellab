import { spread, type Design, type Kit } from "./kit";

/** Designs with much space, where the photos do the talking. */

const small = { font: "newsreader-italic", size: 38, leading: 1.2 } as const;

export const gallery: Design = {
  id: "gallery",
  name: "Gallery",
  mood: "Photos on a museum wall",
  palette: "plaster",
  backdrop: "paper",
  film: "kodak_portra_400",
  fonts: ["instrument", "newsreader-italic"],
  frame: "none",
  titles: ["Slow days", "The long way round", "Things we kept", "Soft light"],
  remarks: ["Untitled", "Study in light", "Seen on a walk", "Quiet hour", "Detail"],
  covers: [
    spread(2, 1, (k) => {
      const i = k.photo(470, k.H * 0.17, 1180, k.H * 0.56);
      k.title(80, k.H * 0.17, 350, { font: "instrument", size: 112, leading: 0.96, lines: 5 });
      k.text(k.words.when, 470, k.H * 0.755, 540, small);
      k.text(k.caption(i), 1130, k.H * 0.755, 520, { ...small, align: "right" });
    }),
    spread(1, 1, (k) => {
      k.photo(190, k.H * 0.12, 700, k.H * 0.58);
      k.title(90, k.H * 0.755, 900, { font: "instrument", size: 118, align: "center", lines: 1 });
      k.text(k.words.when, 90, k.H * 0.86, 900, { ...small, align: "center" });
    }),
  ],
  spreads: [
    spread(2, 1, (k) => {
      const i = k.photo(240, k.H * 0.19, 1600, k.H * 0.58);
      k.text(k.caption(i), 240, k.H * 0.795, 700, small);
    }),
    spread(1, 1, (k) => {
      const i = k.photo(240, k.H * 0.17, 600, k.H * 0.6);
      k.text(k.caption(i), 240, k.H * 0.795, 600, small);
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
    }),
    spread(1, 2, (k) => {
      k.photo(100, k.H * 0.1, 520, k.H * 0.47);
      const i = k.photo(560, k.H * 0.6, 420, k.H * 0.29);
      k.text(k.caption(i), 100, k.H * 0.89, 430, { ...small, anchor: "bottom" });
    }),
    spread(2, 3, (k) => {
      const i = k.photo(110, k.H * 0.12, 560, k.H * 0.52);
      k.photo(790, k.H * 0.32, 760, k.H * 0.42);
      k.photo(1670, k.H * 0.12, 300, k.H * 0.3);
      k.text(k.caption(i), 110, k.H * 0.665, 560, small);
      k.text(k.caption(2), 1670, k.H * 0.445, 300, small);
    }),
    spread(1, 4, (k) => {
      const [w, h] = [400, k.H * 0.34];

      for (const [x, y] of [
        [110, k.H * 0.11],
        [570, k.H * 0.11],
        [110, k.H * 0.53],
        [570, k.H * 0.53],
      ] as const) {
        const i = k.photo(x, y, w, h);
        k.text(k.caption(i), x, y + h + 14, w, { ...small, size: 32 });
      }
    }),
  ],
};

export const index: Design = {
  id: "index",
  name: "Index",
  mood: "Small photos, much air",
  palette: "tide",
  backdrop: "plain",
  film: "fujifilm_pro_400h",
  fonts: ["hanken", "mono"],
  frame: "none",
  titles: ["Notes from outside", "Selected days", "Index of small things", "Left to right"],
  remarks: ["Untitled"],
  covers: [
    spread(1, 1, (k) => {
      k.title(72, 76, 800, { font: "hanken", size: 96, leading: 1, tracking: -0.035, lines: 3 });
      k.photo(540, k.H * 0.42, 540, k.H * 0.42);
      k.text(k.words.when, 72, k.H * 0.84, 420, { font: "mono", size: 34, anchor: "bottom" });
      k.text("→", 72, k.H - 72, 300, { font: "mono", size: 44, anchor: "bottom", color: "accent" });
    }),
    spread(2, 2, (k) => {
      k.title(72, k.H - 72, 860, {
        font: "hanken",
        size: 112,
        tracking: -0.035,
        leading: 0.98,
        anchor: "bottom",
        lines: 3,
      });
      k.photo(72, 72, 420, k.H * 0.38);
      k.photo(760, 72, 1328, k.H * 0.52);
      k.text(k.words.when, 1160, k.H - 72, 700, { font: "mono", size: 34, anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(72, k.H * 0.3, 640, k.H * 0.46);
      numbered(k, i, 72, k.H * 0.3 - 54);
    }),
    spread(2, 2, (k) => {
      const a = k.photo(72, 72, 360, k.H * 0.34);
      const b = k.photo(620, k.H * 0.34, 1000, k.H - k.H * 0.34 - 72);
      numbered(k, a, 72, 72 + k.H * 0.34 + 18);
      numbered(k, b, 1650, k.H - 72 - 34);
    }),
    spread(2, 3, (k) => {
      const a = k.photo(72, k.H - 72 - k.H * 0.36, 420, k.H * 0.36);
      const b = k.photo(560, 72, 760, k.H * 0.44);
      const c = k.photo(1390, k.H - 72 - k.H * 0.5, 540, k.H * 0.5);
      numbered(k, a, 72, k.H - 72 - k.H * 0.36 - 54);
      numbered(k, b, 560, 72 + k.H * 0.44 + 20);
      numbered(k, c, 1390, k.H - 72 - k.H * 0.5 - 54);
    }),
    spread(1, 2, (k) => {
      const a = k.photo(72, 72, 936, k.H * 0.4);
      const b = k.photo(540, k.H * 0.52, 468, k.H * 0.4);
      numbered(k, a, 72, 72 + k.H * 0.4 + 20);
      numbered(k, b, 430, k.H * 0.52 - 4);
    }),
    spread(1, 6, (k) => {
      const [w, h] = [296, (k.H - 144 - 168) / 2];

      for (let n = 0; n < 6; n++) {
        const [x, y] = [72 + (n % 3) * (w + 24), 72 + Math.floor(n / 3) * (h + 92)];
        numbered(k, k.photo(x, y, w, h), x, y + h + 16);
      }
    }),
  ],
};

function numbered(k: Kit, slot: number, x: number, y: number): void {
  k.text(k.number(slot), x, y, 100, { font: "mono", size: 34, color: "accent" });
}

export const haze: Design = {
  id: "haze",
  name: "Haze",
  mood: "Your own colours, out of focus",
  palette: "ink",
  backdrop: "blur",
  film: "kodak_portra_400",
  fonts: ["instrument-italic", "hanken"],
  frame: "round",
  titles: ["Golden hour", "Half asleep", "Warm air", "Until it got dark"],
  remarks: ["Untitled"],
  covers: [
    spread(1, 1, (k) => {
      k.photo(170, k.H * 0.13, 740, k.H * 0.6, { frame: "round", shadow: true });
      k.title(80, k.H * 0.775, 920, {
        font: "instrument-italic",
        size: 122,
        align: "center",
        lines: 1,
        color: "#ffffff",
      });
      k.text(k.words.when, 80, k.H * 0.885, 920, {
        size: 36,
        align: "center",
        color: "#ffffff",
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(90, k.H * 0.12, 900, k.H * 0.76, { frame: "round", shadow: true });
    }),
    spread(2, 1, (k) => {
      k.photo(200, k.H * 0.17, 1760, k.H * 0.66, { frame: "round", shadow: true });
    }),
    spread(1, 2, (k) => {
      k.photo(90, k.H * 0.09, 900, k.H * 0.4, { frame: "round", shadow: true });
      k.photo(90, k.H * 0.51, 900, k.H * 0.4, { frame: "round", shadow: true });
    }),
    spread(2, 3, (k) => {
      k.photo(90, k.H * 0.14, 560, k.H * 0.52, { frame: "round", shadow: true });
      k.photo(710, k.H * 0.34, 720, k.H * 0.4, { frame: "round", shadow: true });
      k.photo(1490, k.H * 0.2, 500, k.H * 0.5, { frame: "round", shadow: true });
    }),
    spread(1, 4, (k) => {
      for (const [x, y] of [
        [90, 0.1],
        [555, 0.1],
        [90, 0.515],
        [555, 0.515],
      ] as const) {
        k.photo(x, k.H * y, 435, k.H * 0.385, { frame: "round", shadow: true });
      }
    }),
  ],
};

export const longview: Design = {
  id: "longview",
  name: "Long view",
  mood: "Photos that run over the fold",
  palette: "newsstand",
  backdrop: "plain",
  film: "kodak_ektar_100",
  fonts: ["syne", "hanken"],
  frame: "none",
  titles: ["Keep going", "Wide open", "Out there", "One more bend"],
  remarks: ["Untitled"],
  covers: [
    spread(2, 1, (k) => {
      const i = k.photo(0, 0, 2160, k.H, { scrim: "bottom" });
      k.title(72, k.H - 72, 936, {
        font: "syne",
        size: 184,
        leading: 0.94,
        tracking: -0.03,
        anchor: "bottom",
        color: "#ffffff",
      });
      k.text(k.words.when, 1160, k.H - 80, 700, {
        size: 36,
        anchor: "bottom",
        color: k.over(i, "bottom"),
      });
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H, { scrim: "bottom" });
      k.title(72, k.H - 72, 936, {
        font: "syne",
        size: 184,
        leading: 0.94,
        tracking: -0.03,
        anchor: "bottom",
        color: "#ffffff",
      });
    }),
  ],
  spreads: [
    spread(2, 1, (k) => {
      k.photo(0, 0, 2160, k.H);
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
    }),
    spread(2, 2, (k) => {
      k.photo(0, 0, 1530, k.H);
      k.photo(1530 + 24, 0, 2160 - 1554, k.H);
    }),
    spread(2, 3, (k) => {
      k.photo(0, 0, 1408, k.H / 2 - 12);
      k.photo(0, k.H / 2 + 12, 1408, k.H / 2 - 12);
      k.photo(1432, 0, 728, k.H);
    }),
    spread(1, 2, (k) => {
      k.photo(0, 0, 1080, k.H / 2 - 12);
      k.photo(0, k.H / 2 + 12, 1080, k.H / 2 - 12);
    }),
    spread(1, 3, (k) => {
      k.photo(0, 0, 528, k.H);
      k.photo(552, 0, 528, k.H / 2 - 12);
      k.photo(552, k.H / 2 + 12, 528, k.H / 2 - 12);
    }),
    spread(2, 4, (k) => {
      k.photo(0, 0, 628, k.H);
      k.photo(652, 0, 856, k.H * 0.42);
      k.photo(652, k.H * 0.42 + 24, 856, k.H * 0.58 - 24);
      k.photo(1532, 0, 628, k.H);
    }),
  ],
};
