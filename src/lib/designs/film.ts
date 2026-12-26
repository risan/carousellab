import { spread, type Design, type Kit } from "./kit";

/** Designs from the darkroom and the cinema. */

const mono = { font: "mono", size: 34, leading: 1.3 } as const;

/** Both strips sit at the same height in every spread, so the film runs on through the whole carousel. */
const strips = (k: Kit) => {
  const h = k.H * 0.4;

  return { h, tops: [k.H * 0.075, k.H * 0.525] as const, inner: h * 0.72, inset: h * 0.14 };
};

function film(k: Kit, slides: number): void {
  const { h, tops } = strips(k);

  for (const top of tops) {
    k.mark("filmstrip", 0, top, slides * 1080, h, { color: "ink" });
  }
}

/** Fills one strip with frames that are 540 wide. Half a slide of offset puts every other frame on a fold. */
function frames(k: Kit, strip: 0 | 1, from: number, count: number, halves: number[] = []): void {
  const { tops, inner, inset } = strips(k);

  for (let i = 0; i < count; i++) {
    const x = from + i * 540;

    if (halves.includes(i)) {
      k.photo(x + 14, tops[strip] + inset, 246, inner);
      k.photo(x + 280, tops[strip] + inset, 246, inner);
    } else {
      k.photo(x + 14, tops[strip] + inset, 512, inner);
    }
  }
}

export const contact: Design = {
  id: "contact",
  name: "Contact sheet",
  mood: "Film strips and a red pencil",
  palette: "darkroom",
  backdrop: "plain",
  film: "kodak_tri_x_400",
  fonts: ["mono", "mono"],
  frame: "none",
  titles: ["Roll 01", "Keep this one", "36 exposures", "Uncut"],
  remarks: ["Untitled"],
  covers: [
    spread(1, 1, (k) => {
      k.photo(72, k.H * 0.075, 936, k.H * 0.66);
      k.title(72, k.H * 0.765, 936, { font: "mono", size: 104, tracking: -0.05, lines: 1 });
      k.mark("underline", 72, k.H * 0.845, 420, 46);
      k.text(k.words.when, 72, k.H * 0.925, 936, { ...mono, anchor: "bottom" });
    }),
  ],
  spreads: [
    spread(1, 1, (k) => {
      const i = k.photo(72, k.H * 0.075, 936, k.H * 0.78);
      k.text(`${k.number(i)}A`, 72, k.H * 0.925, 300, { ...mono, anchor: "bottom" });
      k.text("▸", 708, k.H * 0.925, 300, { ...mono, anchor: "bottom", align: "right" });
    }),
    spread(2, 1, (k) => {
      const i = k.photo(72, k.H * 0.075, 2016, k.H * 0.78);
      k.text(`${k.number(i)}A`, 72, k.H * 0.925, 300, { ...mono, anchor: "bottom" });
    }),
    spread(1, 4, (k) => {
      film(k, 1);
      frames(k, 0, 0, 2);
      frames(k, 1, 0, 2);
      k.mark("cross", 610, strips(k).tops[1] + 70, 130, 130);
    }),
    spread(2, 5, (k) => {
      film(k, 2);

      for (const strip of [0, 1] as const) {
        frames(k, strip, 0, 1);
        frames(k, strip, 1620, 1);
      }

      // An enlargement of the best one lies on top, over the fold.
      k.photo(600, k.H * 0.17, 960, k.H * 0.66, { frame: "print", shadow: true, rot: -2.5 });
      k.mark("circle", 1590, strips(k).tops[0] + 6, 600, strips(k).h - 12, { rot: -4 });
    }),
    spread(2, 8, (k) => {
      film(k, 2);
      frames(k, 0, 0, 4);
      frames(k, 1, 0, 4);
      k.mark("circle", 520, strips(k).tops[1] + 6, 600, strips(k).h - 12, { rot: 4 });
    }),
    spread(2, 7, (k) => {
      film(k, 2);
      frames(k, 0, 270, 3);
      frames(k, 1, 0, 4);
      k.mark("circle", 790, strips(k).tops[0] + 10, 570, strips(k).h - 20, { rot: 5 });
    }),
    spread(2, 9, (k) => {
      film(k, 2);
      frames(k, 0, 0, 4, [1]);
      frames(k, 1, 270, 3, [2]);
      k.mark("circle", 800, strips(k).tops[1] + 10, 570, strips(k).h - 20, { rot: -5 });
    }),
  ],
};

const subtitle = {
  font: "newsreader-italic",
  size: 46,
  align: "center",
  color: "accent",
} as const;

export const stills: Design = {
  id: "stills",
  name: "Film stills",
  mood: "A film that you were in",
  palette: "ink",
  backdrop: "plain",
  film: "cinestill_800t",
  fonts: ["newsreader-italic", "newsreader-italic"],
  frame: "none",
  titles: [
    "We never went home",
    "Nobody was in a hurry",
    "The last warm night",
    "Somewhere near the sea",
  ],
  remarks: [
    "– I could stay here.",
    "– What time is it?",
    "– Does it matter?",
    "– One more, then home.",
    "– Listen.",
  ],
  covers: [
    spread(1, 1, (k) => {
      k.photo(0, k.H * 0.2, 1080, k.H * 0.52);
      k.title(90, k.H * 0.765, 900, { ...subtitle, size: 64, leading: 1.1 });
      k.text(k.words.when, 90, k.H * 0.12, 900, {
        font: "newsreader",
        size: 36,
        align: "center",
      });
    }),
  ],
  spreads: [
    spread(2, 1, (k) => {
      const i = k.photo(0, k.H * 0.17, 2160, k.H * 0.66);
      k.text(k.caption(i), 90, k.H * 0.865, 900, subtitle);
    }),
    spread(1, 1, (k) => {
      const i = k.photo(0, k.H * 0.2, 1080, k.H * 0.55);
      k.text(k.caption(i), 90, k.H * 0.8, 900, subtitle);
    }),
    spread(1, 2, (k) => {
      k.photo(0, k.H * 0.055, 1080, k.H * 0.43);
      k.photo(0, k.H * 0.515, 1080, k.H * 0.43);
    }),
    spread(1, 3, (k) => {
      for (let n = 0; n < 3; n++) {
        k.photo(0, k.H * (0.03 + n * 0.317), 1080, k.H * 0.306);
      }
    }),
    spread(2, 3, (k) => {
      k.photo(0, k.H * 0.2, 600, k.H * 0.6);
      k.photo(620, k.H * 0.2, 920, k.H * 0.6);
      const i = k.photo(1560, k.H * 0.2, 600, k.H * 0.6);
      k.text(k.caption(i), 1170, k.H * 0.85, 900, subtitle);
    }),
    spread(1, 6, (k) => {
      for (let n = 0; n < 6; n++) {
        k.photo((n % 2) * 550, k.H * (0.03 + Math.floor(n / 2) * 0.317), 530, k.H * 0.306);
      }
    }),
  ],
};
