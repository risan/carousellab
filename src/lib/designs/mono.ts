import { spread, type Design, type Kit } from "./kit";

/** Black and white. The words are the design, and the photos stay plain. */

const tight = { font: "tight", tracking: -0.055, leading: 1 } as const;
const note = { font: "tight-medium", size: 36, leading: 1.2 } as const;

export const lowercase: Design = {
  id: "lowercase",
  name: "Lowercase",
  mood: "One big line, one big photo",
  palette: "mono",
  backdrop: "plain",
  film: "kodak_tri_x_400",
  fonts: ["tight", "tight-medium"],
  frame: "none",
  titles: ["nothing planned", "good days only", "slow sunday", "we went outside"],
  remarks: ["same time tomorrow", "no notes", "all of this", "stay a bit", "as it was"],
  covers: [
    spread(2, 1, (k) => {
      k.photo(0, 0, 2160, k.H * 0.7);
      k.title(40, k.H - 52, 2080, { ...tight, size: k.H * 0.27, lines: 1, anchor: "bottom" });
    }),
    spread(1, 1, (k) => {
      k.title(44, 40, 992, { ...tight, size: k.H * 0.175, lines: 2 });
      k.photo(0, k.H * 0.42, 1080, k.H * 0.58);
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
    }),
    spread(2, 1, (k) => {
      k.photo(0, k.H * 0.3, 2160, k.H * 0.7);
      k.text(k.remark(), 40, 40, 2080, { ...tight, size: k.H * 0.22, lines: 1 });
    }),
    spread(2, 2, (k) => {
      k.photo(0, 0, 1080, k.H);
      k.text(k.remark(), 1124, 40, 980, { ...tight, size: k.H * 0.15, lines: 2 });
      const i = k.photo(1620, k.H * 0.58, 540, k.H * 0.42);
      k.text(k.caption(i), 1128, k.H - 48, 450, { ...note, anchor: "bottom" });
    }),
    spread(1, 2, (k) => {
      k.photo(0, 0, 1080, k.H / 2);
      k.photo(0, k.H / 2, 1080, k.H / 2);
    }),
    spread(1, 4, (k) => {
      for (let n = 0; n < 4; n++) {
        k.photo((n % 2) * 540, (Math.floor(n / 2) * k.H) / 2, 540, k.H / 2);
      }
    }),
  ],
};

/** Slides take turns: one is black on white, the next one is white on black. */
function flip(k: Kit, slide = 0): "ink" | "paper" {
  const isDark = (k.before.slides + slide) % 2 === 0;

  if (isDark) {
    k.mark("block", slide * 1080, 0, 1080, k.H, { color: "ink" });
  }

  return isDark ? "paper" : "ink";
}

const digits = { ...tight, tracking: -0.07, lines: 1 } as const;

export const numbers: Design = {
  id: "numbers",
  name: "Numbers",
  mood: "Count your photos, very large",
  palette: "mono",
  backdrop: "plain",
  film: "ilford_hp5_plus",
  fonts: ["tight", "tight-medium"],
  frame: "none",
  titles: ["ten out of ten", "in no order", "the short list", "keep count"],
  remarks: ["again", "still this one", "easily", "no question", "worth it"],
  covers: [
    spread(1, 1, (k) => {
      const color = flip(k);
      k.photo(540, 0, 540, k.H * 0.48);
      k.text(k.words.when, 48, 48, 440, { ...note, color });
      k.title(44, k.H - 60, 992, {
        ...tight,
        size: k.H * 0.19,
        lines: 2,
        anchor: "bottom",
        color,
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const color = flip(k);
      const size = k.H * 0.42;
      k.text(k.number(0), 20, k.H * 0.02, 1040, { ...digits, size, color });
      // The photo covers the feet of the number.
      const i = k.photo(0, k.H * 0.36, 1080, k.H * 0.64);
      k.text(k.caption(i), 640, 48, 392, { ...note, align: "right", color });
    }),
    spread(2, 1, (k) => {
      const [first] = [flip(k), flip(k, 1)];
      k.text(k.number(0), 20, k.H * 0.02, 1040, { ...digits, size: k.H * 0.42, color: first });
      k.photo(0, k.H * 0.36, 2160, k.H * 0.64);
    }),
    spread(1, 2, (k) => {
      const color = flip(k);
      const size = k.H * 0.28;
      // Room for the last digit: it is wider than its share when letters are set this tight.
      k.text(k.number(0), 564, k.H * 0.1, 470, { ...digits, size, color });
      k.text(k.number(1), 24, k.H * 0.6, 470, { ...digits, size, color });
      k.photo(0, 0, 540, k.H / 2);
      k.photo(540, k.H / 2, 540, k.H / 2);
    }),
    spread(1, 4, (k) => {
      const color = flip(k);
      const [w, h] = [540, (k.H - 128) / 2];

      for (let n = 0; n < 4; n++) {
        const [x, y] = [Math.floor(n / 2) * w, (n % 2) * (h + 64) + 64];
        k.photo(x, y, w, h);
        k.text(k.number(n), x + 24, y - 54, 300, { ...note, color });
      }
    }),
  ],
};

const printed = { font: "mono", size: 38, leading: 1.3, caps: true, lines: 1 } as const;

function row(k: Kit, x: number, y: number, slot: number, name: string): void {
  k.text(k.number(slot), x, y, 90, printed);
  k.text(name, x + 110, y, 620, printed);
  k.text("1x", x + 760, y, 176, { ...printed, align: "right" });
}

const rule = (k: Kit, x: number, y: number) =>
  k.text("-".repeat(60), x, y, 936, { ...printed, align: "center" });

export const receipt: Design = {
  id: "receipt",
  name: "Receipt",
  mood: "What the day cost you",
  palette: "mono",
  backdrop: "plain",
  film: "kodak_tri_x_400",
  fonts: ["mono", "mono"],
  frame: "none",
  titles: ["One good day", "Weekend, itemised", "Proof of fun", "Thank you, come again"],
  remarks: [
    "Fresh air",
    "Zero emails",
    "Long walk",
    "Bad jokes",
    "Second coffee",
    "No plans",
    "Wrong turn",
    "Good song",
    "Late lunch",
    "Window seat",
    "Big laugh",
    "Quiet hour",
  ],
  covers: [
    spread(2, 1, (k) => {
      const [x, H] = [72, k.H];
      k.title(x, H * 0.07, 936, { ...printed, size: 92, leading: 1.1, align: "center", lines: 2 });
      k.text(k.words.when, x, H * 0.24, 936, { ...printed, align: "center" });
      rule(k, x, H * 0.3);

      for (let n = 0; n < 5; n++) {
        row(k, x, H * (0.355 + n * 0.05), n, k.remark(n));
      }

      rule(k, x, H * 0.615);
      k.text("Total", x, H * 0.665, 400, { ...printed, size: 72 });
      k.text("0.00", x + 436, H * 0.665, 500, { ...printed, size: 72, align: "right" });
      k.mark("barcode", x, H * 0.79, 936, H * 0.14, { color: "ink" });
      k.photo(1080, 0, 1080, H);
    }),
    spread(1, 1, (k) => {
      const H = k.H;
      k.photo(0, 0, 1080, H * 0.56);
      k.title(72, H * 0.735, 936, {
        ...printed,
        size: 84,
        leading: 1.1,
        align: "center",
        lines: 2,
        anchor: "bottom",
      });
      rule(k, 72, H * 0.76);
      k.mark("barcode", 72, H * 0.83, 936, H * 0.11, { color: "ink" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(72, 72, 936, k.H - 72 - 190);
      row(k, 72, k.H - 124, i, k.remark(i));
    }),
    spread(2, 1, (k) => {
      const i = k.photo(72, 72, 2016, k.H - 72 - 190);
      row(k, 72, k.H - 124, i, k.remark(i));
      k.mark("barcode", 1500, k.H - 138, 588, 84, { color: "ink" });
    }),
    spread(1, 2, (k) => {
      const h = (k.H - 72 - 2 * 130) / 2;

      for (let n = 0; n < 2; n++) {
        const y = 72 + n * (h + 130);
        k.photo(72, y, 936, h);
        row(k, 72, y + h + 34, n, k.remark(n));
      }
    }),
    spread(1, 4, (k) => {
      const [w, h] = [456, (k.H - 72 - 300 - 24) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(72 + Math.floor(n / 2) * (w + 24), 72 + (n % 2) * (h + 24), w, h);
        row(k, 72, k.H - 270 + n * 56, n, k.remark(n));
      }
    }),
  ],
};

/** A strip from a photo booth, turned around its middle. */
function strip(k: Kit, x: number, y: number, h: number, count: number, rot: number): void {
  const gap = h * 0.022;
  const side = (h - gap * (count + 1)) / count;
  const w = side * (count > 3 ? 1.35 : 0.98) + 2 * gap;
  const angle = (rot * Math.PI) / 180;
  k.mark("block", x - w / 2, y - h / 2, w, h, { rot, color: "ink" });

  for (let n = 0; n < count; n++) {
    const along = (n - (count - 1) / 2) * (side + gap);
    const [cx, cy] = [x - Math.sin(angle) * along, y + Math.cos(angle) * along];
    k.photo(cx - w / 2 + gap, cy - side / 2, w - 2 * gap, side, { rot });
  }
}

export const booth: Design = {
  id: "booth",
  name: "Photo booth",
  mood: "Strips of four, still warm",
  palette: "fog",
  backdrop: "plain",
  film: "ilford_hp5_plus",
  fonts: ["tight", "tight-medium"],
  frame: "none",
  titles: ["us again", "one more try", "nobody blinked", "do a serious one"],
  remarks: ["take two", "ok, last one", "you moved", "keep this one"],
  covers: [
    spread(1, 3, (k) => {
      strip(k, 770, k.H * 0.5, k.H * 1.08, 3, 4);
      k.title(44, 44, 420, { ...tight, size: 150, lines: 4 });
      k.text(k.words.when, 48, k.H - 48, 330, { ...note, anchor: "bottom" });
    }),
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H * 0.72);
      k.title(44, k.H - 60, 992, { ...tight, size: k.H * 0.18, lines: 1, anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.mark("block", 118, k.H * 0.1 - 22, 844, k.H * 0.74 + 44, { color: "ink" });
      const i = k.photo(140, k.H * 0.1, 800, k.H * 0.74);
      k.text(k.caption(i), 118, k.H * 0.89, 800, note);
    }),
    spread(1, 2, (k) => {
      strip(k, 540, k.H * 0.5, k.H * 0.94, 2, -3);
    }),
    spread(1, 3, (k) => {
      strip(k, 400, k.H * 0.5, k.H * 1.08, 3, -4);
      k.text(k.remark(), 790, k.H - 48, 250, { ...note, anchor: "bottom", align: "right" });
    }),
    spread(1, 4, (k) => {
      strip(k, 540, k.H * 0.5, k.H * 1.08, 4, 3);
    }),
    spread(2, 9, (k) => {
      strip(k, 380, k.H * 0.5, k.H * 1.08, 3, -4);
      strip(k, 1080, k.H * 0.5, k.H * 1.08, 3, 3);
      strip(k, 1780, k.H * 0.5, k.H * 1.08, 3, -2);
    }),
  ],
};

const soft = { font: "instrument-italic", tracking: -0.03, leading: 0.9 } as const;

export const midnight: Design = {
  id: "midnight",
  name: "Midnight",
  mood: "White italics on black",
  palette: "noir",
  backdrop: "plain",
  film: "kodak_tri_x_400",
  fonts: ["instrument-italic", "tight-medium"],
  frame: "none",
  titles: ["still awake", "home by six", "the long way home", "don't wait up"],
  remarks: ["not yet", "one more hour", "almost light", "say it again", "somewhere loud"],
  covers: [
    spread(2, 1, (k) => {
      // Leaves room for accents, and for an italic J, which starts far to the left.
      k.title(90, k.H * 0.06, 1990, { ...soft, size: k.H * 0.36, lines: 1 });
      k.photo(620, k.H * 0.43, 1540, k.H * 0.57);
      k.text(k.words.when, 48, k.H - 48, 500, { ...note, anchor: "bottom" });
    }),
    spread(1, 1, (k) => {
      k.photo(270, k.H * 0.09, 540, k.H * 0.46);
      k.title(40, k.H * 0.6, 1000, { ...soft, size: k.H * 0.19, align: "center", lines: 2 });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      k.photo(0, 0, 1080, k.H);
    }),
    spread(1, 1, (k) => {
      k.photo(270, k.H * 0.12, 540, k.H * 0.5);
      k.text(k.remark(), 60, k.H * 0.68, 960, {
        ...soft,
        size: k.H * 0.13,
        align: "center",
        lines: 1,
      });
    }),
    spread(2, 1, (k) => {
      k.photo(0, k.H * 0.16, 2160, k.H * 0.68);
    }),
    spread(1, 2, (k) => {
      k.photo(48, 48, 480, k.H - 96);
      k.photo(552, 48, 480, k.H - 96);
    }),
    spread(2, 4, (k) => {
      for (let n = 0; n < 4; n++) {
        k.photo(48 + n * 522, n % 2 ? k.H * 0.2 : 48, 498, k.H * 0.8 - 48);
      }
    }),
    spread(1, 4, (k) => {
      const [w, h] = [480, (k.H - 120) / 2];

      for (let n = 0; n < 4; n++) {
        k.photo(48 + (n % 2) * (w + 24), 48 + Math.floor(n / 2) * (h + 24), w, h);
      }
    }),
  ],
};
