import { STRING_SPAN, stringDrop } from "../marks";
import { spread, type Design, type Kit } from "./kit";

/** Designs with prints, tape, stamps and handwriting. */

export const tilt = (k: Kit, most: number) => (k.next() - 0.5) * 2 * most;

/** A print that is held by a piece of tape. */
export function taped(
  k: Kit,
  x: number,
  y: number,
  w: number,
  h: number,
  rot: number,
  tape = 190,
): number {
  const slot = k.photo(x, y, w, h, { frame: "print", shadow: true, rot });
  const angle = (rot * Math.PI) / 180;
  k.mark(
    "tape",
    x + w / 2 + Math.sin(angle) * (h / 2) - tape / 2,
    y + h / 2 - Math.cos(angle) * (h / 2) - (tape * 30) / 190,
    tape,
    (tape * 58) / 190,
    {
      rot: rot + tilt(k, 5),
    },
  );

  return slot;
}

const pen = { font: "reenie", size: 88, leading: 0.9 } as const;

export const scrapbook: Design = {
  id: "scrapbook",
  name: "Scrapbook",
  mood: "Prints, tape and a pen",
  palette: "sky",
  backdrop: "grid",
  film: "kodak_gold_200",
  fonts: ["reenie", "reenie"],
  frame: "print",
  titles: ["the best bits", "remember this?", "what a week", "us, lately"],
  remarks: ["this one!", "again please", "ok wow", "<3", "still smiling", "don't forget this"],
  covers: [
    spread(2, 3, (k) => {
      taped(k, 120, k.H * 0.1, 780, k.H * 0.5, -3);
      taped(k, 800, k.H * 0.36, 620, k.H * 0.5, 4);
      taped(k, 1470, k.H * 0.12, 560, k.H * 0.46, -2);
      k.title(80, k.H * 0.665, 690, { font: "reenie", size: 210, leading: 0.72, rot: -3 });
      k.mark("underline", 110, k.H * 0.915, 470, 60);
      k.text(k.words.when, 1500, k.H * 0.63, 500, { ...pen, rot: -2 });
      k.mark("heart", 1840, k.H * 0.72, 130, 122, { rot: 10 });
    }),
    spread(1, 1, (k) => {
      taped(k, 130, k.H * 0.11, 820, k.H * 0.56, -2.5);
      k.title(90, k.H * 0.71, 900, {
        font: "reenie",
        size: 210,
        leading: 0.72,
        align: "center",
        lines: 1,
      });
      k.text(k.words.when, 90, k.H * 0.86, 900, { ...pen, align: "center" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = taped(k, 120, k.H * 0.13, 840, k.H * 0.6, tilt(k, 3));
      k.text(k.caption(i), 160, k.H * 0.79, 600, { ...pen, rot: -2 });
      k.mark("sparkle", 830, k.H * 0.78, 120, 120, { rot: 8 });
    }),
    spread(2, 1, (k) => {
      const i = taped(k, 320, k.H * 0.12, 1440, k.H * 0.64, -1.6);
      k.text(k.caption(i), 1220, k.H * 0.81, 600, { ...pen, rot: -2 });
      k.mark("arrow", 1010, k.H * 0.79, 170, 130, { rot: 190 });
    }),
    spread(1, 2, (k) => {
      taped(k, 80, k.H * 0.08, 720, k.H * 0.42, -4);
      const i = taped(k, 330, k.H * 0.49, 670, k.H * 0.41, 3);
      k.text(k.caption(i), 60, k.H * 0.72, 260, { ...pen, rot: -5 });
    }),
    spread(2, 3, (k) => {
      taped(k, 90, k.H * 0.1, 600, k.H * 0.52, 3);
      const i = taped(k, 700, k.H * 0.3, 800, k.H * 0.5, -3);
      taped(k, 1520, k.H * 0.09, 480, k.H * 0.42, 4);
      k.text(k.caption(i), 160, k.H * 0.72, 480, { ...pen, rot: -3 });
      k.mark("flower", 1720, k.H * 0.64, 210, 210, { rot: 12 });
    }),
    spread(1, 4, (k) => {
      taped(k, 50, k.H * 0.06, 500, k.H * 0.42, -4);
      taped(k, 540, k.H * 0.1, 480, k.H * 0.38, 3);
      taped(k, 80, k.H * 0.52, 470, k.H * 0.38, 2.5);
      taped(k, 530, k.H * 0.53, 500, k.H * 0.41, -3);
    }),
  ],
};

/** An instant picture on a string. The string has the same shape in each slide. */
function pegged(k: Kit, x: number, w: number, rot: number, drop = 90): number {
  const top = k.H * 0.15;
  const h = w * 1.2;
  const middle = x + w / 2;
  const y = top + stringDrop(middle % STRING_SPAN, drop);
  const slot = k.photo(x, y - 8, w, h, { frame: "instant", shadow: true, rot });
  k.mark("clip", middle - 17 - Math.sin((-rot * Math.PI) / 180) * h * 0.5, y - 44, 34, 92, { rot });

  return slot;
}

function line(k: Kit, slides: number): void {
  k.mark("string", 0, k.H * 0.15, slides * 1080, 90, { color: "ink" });
}

const hand = { font: "homemade", size: 50, leading: 1.5 } as const;

export const instants: Design = {
  id: "instants",
  name: "Washing line",
  mood: "Instant pictures on a string",
  palette: "butter",
  backdrop: "paper",
  film: "fujifilm_instax_mini",
  fonts: ["homemade", "homemade"],
  frame: "instant",
  titles: ["sunday people", "all of it", "summer, mostly", "hello again"],
  remarks: ["keep this one", "so good", "again soon", "just because", "you had to be there"],
  covers: [
    spread(1, 1, (k) => {
      line(k, 1);
      const w = Math.min(760, k.H * 0.47);
      pegged(k, 540 - w / 2, w, -2.5);
      k.title(80, k.H * 0.925, 920, {
        font: "homemade",
        size: 74,
        leading: 1.45,
        align: "center",
        anchor: "bottom",
        lines: 1,
      });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      line(k, 1);
      const w = Math.min(820, k.H * 0.55);
      pegged(k, 540 - w / 2, w, tilt(k, 3));
    }),
    spread(1, 2, (k) => {
      line(k, 1);
      const w = Math.min(560, k.H * 0.5);
      const i = pegged(k, 24, w, -4);
      pegged(k, 1056 - w, w, 3.5);
      k.text(k.caption(i), 80, k.H * 0.88, 920, { ...hand, anchor: "bottom", align: "center" });
    }),
    spread(2, 3, (k) => {
      line(k, 2);
      const w = Math.min(640, k.H * 0.5);
      const i = pegged(k, 60, w, 3);
      pegged(k, 1080 - w / 2, w, -2);
      pegged(k, 2100 - w, w, 4);
      k.text(k.caption(i), 80, k.H * 0.9, 920, { ...hand, anchor: "bottom" });
      k.mark("sun", 1800, k.H * 0.79, 190, 190);
    }),
    spread(1, 4, (k) => {
      line(k, 1);
      const w = Math.min(410, k.H * 0.31);
      pegged(k, 100, w, -4);
      pegged(k, 980 - w, w, 3);

      for (const [x, rot] of [
        [150, 3],
        [930 - w, -5],
      ] as const) {
        k.photo(x, k.H * 0.565, w, w * 1.2, { frame: "instant", shadow: true, rot });
      }
    }),
  ],
};

const script = { font: "pinyon", leading: 1.05 } as const;

export const postcards: Design = {
  id: "postcards",
  name: "Postcards",
  mood: "Stamps from far away",
  palette: "forest",
  backdrop: "paper",
  film: "kodak_kodachrome_64",
  fonts: ["pinyon", "newsreader-italic"],
  frame: "stamp",
  titles: ["With love", "Wish you were here", "From far away", "Dear you"],
  remarks: ["Thinking of you", "See you soon", "All my love", "More next week"],
  covers: [
    spread(1, 1, (k) => {
      k.photo(180, k.H * 0.1, 720, k.H * 0.6, { frame: "stamp", shadow: true });
      k.title(60, k.H * 0.745, 960, {
        ...script,
        size: 176,
        align: "center",
        color: "accent",
        lines: 1,
      });
      k.text(k.words.when, 90, k.H * 0.895, 900, { ...small, align: "center" });
    }),
    spread(2, 3, (k) => {
      k.title(70, k.H * 0.07, 980, { ...script, size: 196, color: "accent", leading: 0.95 });
      k.text(k.words.when, 84, k.H * 0.88, 420, { ...small, anchor: "bottom" });
      k.photo(480, k.H * 0.39, 780, k.H * 0.5, { frame: "stamp", shadow: true, rot: -3 });
      k.photo(1180, k.H * 0.09, 460, k.H * 0.4, { frame: "stamp", shadow: true, rot: 4 });
      k.photo(1560, k.H * 0.43, 520, k.H * 0.46, { frame: "stamp", shadow: true, rot: -2 });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(110, k.H * 0.11, 860, k.H * 0.66, { frame: "stamp", shadow: true });
      k.text(k.caption(i), 110, k.H * 0.815, 860, {
        ...script,
        size: 92,
        align: "center",
        color: "accent",
      });
    }),
    spread(2, 1, (k) => {
      k.photo(250, k.H * 0.14, 1660, k.H * 0.72, { frame: "stamp", shadow: true });
    }),
    spread(1, 2, (k) => {
      k.photo(80, k.H * 0.08, 640, k.H * 0.47, { frame: "stamp", shadow: true, rot: -3 });
      k.photo(400, k.H * 0.47, 600, k.H * 0.45, { frame: "stamp", shadow: true, rot: 3 });
      k.mark("sparkle", 810, k.H * 0.2, 130, 130, { rot: 12 });
    }),
    spread(2, 3, (k) => {
      k.photo(90, k.H * 0.12, 640, k.H * 0.56, { frame: "stamp", shadow: true, rot: 2 });
      const i = k.photo(690, k.H * 0.4, 820, k.H * 0.48, { frame: "stamp", shadow: true, rot: -3 });
      k.photo(1470, k.H * 0.1, 580, k.H * 0.54, { frame: "stamp", shadow: true, rot: 3 });
      k.text(k.caption(i), 1580, k.H * 0.75, 520, { ...script, size: 92, color: "accent" });
      k.mark("sparkle", 890, k.H * 0.16, 170, 170, { rot: 10 });
    }),
    spread(1, 4, (k) => {
      for (const [x, y, rot] of [
        [80, 0.08, -2],
        [560, 0.1, 2],
        [90, 0.5, 2],
        [555, 0.52, -2],
      ] as const) {
        k.photo(x, k.H * y, 440, k.H * 0.4, { frame: "stamp", shadow: true, rot });
      }
    }),
  ],
};

const small = { font: "newsreader-italic", size: 38, leading: 1.2 } as const;
