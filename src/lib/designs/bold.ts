import { spread, type Design, type Kit } from "./kit";

/** Designs with large type and strong colours. */

const folio = { font: "hanken", size: 30 } as const;

/** The small line that magazines have at the bottom of each page. */
function foot(k: Kit, x = 72): void {
  const page = String(k.before.slides + 1 + Math.floor(x / 1080)).padStart(2, "0");
  k.text(page, x, k.H - 56, 936, { ...folio, anchor: "bottom", align: "right" });
  k.text(k.words.title, x, k.H - 56, 700, { ...folio, anchor: "bottom", lines: 1 });
}

export const issue: Design = {
  id: "issue",
  name: "Issue one",
  mood: "Your life as a magazine",
  palette: "newsstand",
  backdrop: "plain",
  film: "kodak_portra_400",
  fonts: ["bodoni", "hanken"],
  frame: "none",
  titles: ["Soft season", "Good company", "Off hours", "The good issue"],
  remarks: ["Nothing planned", "In good light", "All day long", "Worth keeping", "No hurry"],
  covers: [
    spread(1, 1, (k) => {
      const i = k.photo(0, 0, 1080, k.H, { scrim: "top" });
      k.title(48, 48, 984, {
        font: "bodoni",
        size: 236,
        leading: 0.86,
        tracking: -0.045,
        align: "center",
        color: "#ffffff",
      });
      k.text("No. 1", 64, k.H - 60, 400, {
        size: 32,
        anchor: "bottom",
        color: k.over(i, "bottom"),
      });
      k.text(k.words.when, 516, k.H - 60, 500, {
        size: 32,
        anchor: "bottom",
        align: "right",
        color: k.over(i, "bottom"),
      });
    }),
  ],
  spreads: [
    spread(2, 2, (k) => {
      k.photo(0, 0, 1440, k.H * 0.72);
      const i = k.photo(1560, k.H * 0.3, 528, k.H * 0.42);
      k.text(k.remark(), 64, k.H * 0.745, 1500, {
        font: "bodoni-italic",
        size: k.H * 0.125,
        leading: 1,
        tracking: -0.03,
        lines: 1,
      });
      k.text(k.caption(i), 1560, k.H * 0.735, 528, folio);
      foot(k, 72);
      foot(k, 1152);
    }),
    spread(1, 1, (k) => {
      const i = k.photo(72, 72, 936, k.H * 0.7);
      k.text(k.caption(i), 72, k.H * 0.79, 600, { font: "bodoni-italic", size: 60, leading: 1 });
      foot(k);
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
    }),
    spread(1, 2, (k) => {
      k.photo(72, 72, 600, k.H * 0.6);
      k.photo(696, 72, 312, k.H * 0.28);
      k.text(k.number(0), 690, k.H * 0.6 + 92, 330, {
        font: "bodoni",
        size: 210,
        leading: 0.8,
        tracking: -0.05,
        color: "accent",
        anchor: "bottom",
      });
      k.text(k.remark(1), 72, k.H * 0.72, 800, {
        font: "bodoni-italic",
        size: 76,
        leading: 1.02,
        lines: 2,
      });
      foot(k);
    }),
    spread(2, 3, (k) => {
      k.photo(72, k.H * 0.36, 468, k.H * 0.5);
      k.photo(564, 0, 1032, k.H * 0.86);
      k.photo(1620, k.H * 0.36, 468, k.H * 0.5);
      k.text(k.words.when, 72, 64, 460, { font: "bodoni-italic", size: 76, leading: 1 });
      foot(k, 72);
      foot(k, 1152);
    }),
    spread(1, 4, (k) => {
      const [w, h] = [456, (k.H - 72 - 120 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(72 + (n % 2) * (w + 24), 72 + Math.floor(n / 2) * (h + 24), w, h);
      }

      foot(k);
    }),
  ],
};

const loudly = {
  font: "anton",
  caps: true,
  leading: 0.95,
  tracking: -0.01,
  color: "accent",
} as const;

export const loud: Design = {
  id: "loud",
  name: "Loud",
  mood: "A poster that you can swipe",
  palette: "cobalt",
  backdrop: "plain",
  film: "kodak_ektar_100",
  fonts: ["anton", "space"],
  frame: "none",
  titles: ["Big summer", "Go outside", "No plans", "Stay out late"],
  remarks: ["More of this", "Yes please", "Again", "All of it"],
  covers: [
    spread(2, 1, (k) => {
      k.photo(600, k.H * 0.29, 1000, k.H * 0.5);
      // The words run over the fold and over the photo.
      k.title(48, k.H * 0.05, 2060, { ...loudly, size: k.H * 0.36, lines: 1, leading: 1.05 });
      k.text(k.words.when, 60, k.H - 64, 480, { font: "space", size: 36, anchor: "bottom" });
      k.mark("flower", 1720, k.H * 0.6, 300, 300, { color: "ink" });
    }),
    spread(1, 1, (k) => {
      k.photo(60, k.H * 0.4, 960, k.H * 0.6 - 60);
      k.title(52, 36, 976, { ...loudly, size: k.H * 0.21, leading: 0.98 });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
      k.text(k.number(0), 48, k.H - 24, 700, { ...loudly, size: 330, anchor: "bottom" });
    }),
    spread(2, 2, (k) => {
      k.photo(60, 60, 600, k.H - 120);
      k.photo(720, k.H * 0.33, 1380, k.H * 0.67 - 60);
      k.text(k.remark(), 712, 30, 1400, {
        ...loudly,
        size: k.H * 0.27,
        lines: 1,
        leading: 1.05,
        color: "ink",
      });
    }),
    spread(1, 2, (k) => {
      k.photo(60, 60, 960, k.H * 0.5 - 75);
      k.photo(60, k.H * 0.5 + 15, 960, k.H * 0.5 - 75);
    }),
    spread(2, 3, (k) => {
      k.mark("block", 1080, 0, 1080, k.H);
      k.photo(60, k.H * 0.3, 480, k.H * 0.7 - 60);
      k.photo(600, 60, 960, k.H * 0.62);
      k.photo(1620, k.H * 0.38, 480, k.H * 0.62 - 60);
      k.text(k.number(0), 48, 40, 480, { ...loudly, size: k.H * 0.22, leading: 1 });
      k.text(k.words.when, 600, k.H - 60, 420, { font: "space", size: 36, anchor: "bottom" });
    }),
    spread(1, 4, (k) => {
      const [w, h] = [465, (k.H - 150) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(60 + (n % 2) * (w + 30), 60 + Math.floor(n / 2) * (h + 30), w, h);
      }
    }),
  ],
};

export const tiles: Design = {
  id: "tiles",
  name: "Tiles",
  mood: "Blocks of colour and photos",
  palette: "lilac",
  backdrop: "plain",
  film: "fujifilm_superia_200",
  fonts: ["shoulders", "space"],
  frame: "none",
  titles: ["Bits and pieces", "Colour days", "All together now", "Pick a square"],
  remarks: ["More", "Again", "This too"],
  covers: [
    spread(2, 3, (k) => {
      const [c, r] = [540, k.H / 3];
      k.mark("block", 0, 0, 2 * c, r, { color: "accent" });
      k.title(44, 26, 2 * c - 88, { ...tileType, size: r * 0.52, color: "paper" });
      k.photo(0, r, 3 * c, 2 * r);
      k.photo(2 * c, 0, c, r);
      k.mark("block", 3 * c, 0, c, r, { color: "ink" });
      k.mark("sun", 3 * c + 95, r / 2 - 175, 350, 350, { color: "accent" });
      k.photo(3 * c, r, c, 2 * r);
    }),
    spread(1, 1, (k) => {
      k.mark("block", 0, k.H * 0.64, 1080, k.H * 0.36, { color: "accent" });
      k.photo(0, 0, 1080, k.H * 0.64);
      k.title(48, k.H * 0.665, 984, { ...tileType, size: k.H * 0.17, color: "paper" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.mark("block", 0, k.H * 0.75, 540, k.H * 0.25, { color: "ink" });
      k.mark("block", 540, k.H * 0.75, 540, k.H * 0.25, { color: "accent" });
      k.photo(0, 0, 1080, k.H * 0.75);
      k.text(k.number(0), 44, k.H * 0.77, 460, {
        ...tileType,
        size: k.H * 0.2,
        leading: 1,
        color: "paper",
      });
      k.mark("smile", 810 - 105, k.H * 0.875 - 105, 210, 210, { color: "paper" });
    }),
    spread(2, 3, (k) => {
      const [c, r] = [540, k.H / 3];
      k.photo(0, 0, c, 2 * r);
      k.mark("block", 0, 2 * r, c, r, { color: "soft" });
      k.mark("flower", 130, 2 * r + r / 2 - 140, 280, 280, { color: "accent" });
      k.photo(c, 0, 2 * c, 2 * r);
      k.mark("block", c, 2 * r, 2 * c, r, { color: "ink" });
      k.text(k.words.title, c + 44, 2 * r + 26, 2 * c - 88, {
        ...tileType,
        size: r * 0.52,
        color: "paper",
        lines: 2,
      });
      k.mark("block", 3 * c, 0, c, r, { color: "accent" });
      k.mark("disc", 3 * c + 110, r / 2 - 160, 320, 320, { color: "paper" });
      k.photo(3 * c, r, c, 2 * r);
    }),
    spread(1, 2, (k) => {
      k.photo(0, 0, 1080, k.H / 2);
      k.photo(540, k.H / 2, 540, k.H / 2);
      k.mark("block", 0, k.H / 2, 540, k.H / 2, { color: "soft" });
      k.mark("heart", 130, k.H * 0.75 - 130, 280, 260, { color: "accent" });
    }),
    spread(2, 1, (k) => {
      k.photo(0, 0, 1620, k.H);
      k.mark("block", 1620, 0, 540, k.H / 2, { color: "accent" });
      k.mark("block", 1620, k.H / 2, 540, k.H / 2, { color: "ink" });
      k.mark("sparkle", 1890 - 160, k.H * 0.25 - 160, 320, 320, { color: "paper" });
      k.text(k.words.when, 1660, k.H - 40, 460, {
        font: "space",
        size: 40,
        anchor: "bottom",
        color: "paper",
      });
    }),
    spread(1, 4, (k) => {
      const r = k.H / 3;
      k.photo(0, 0, 540, r);
      k.photo(540, 0, 540, 2 * r);
      k.photo(0, r, 540, 2 * r);
      k.photo(540, 2 * r, 540, r);
    }),
  ],
};

const tileType = { font: "shoulders", caps: true, leading: 0.9, tracking: -0.01 } as const;
