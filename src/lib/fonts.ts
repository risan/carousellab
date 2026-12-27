export interface Font {
  name: string;
  family: string;
  /** What comes before the size in a CSS font value. */
  style: string;
  kind: "Serif" | "Sans" | "Hand" | "Mono" | "Loud";
}

const font = (kind: Font["kind"], name: string, family: string, style = "400"): Font => ({
  kind,
  name,
  family,
  style,
});

/** Each entry is one finished style, because a good weight and slant were already picked for it. */
export const FONTS: Record<string, Font> = {
  instrument: font("Serif", "Instrument", "Instrument Serif"),
  "instrument-italic": font("Serif", "Instrument Italic", "Instrument Serif", "italic 400"),
  bodoni: font("Serif", "Bodoni", "Bodoni Moda Variable", "500"),
  "bodoni-italic": font("Serif", "Bodoni Italic", "Bodoni Moda Variable", "italic 500"),
  newsreader: font("Serif", "Newsreader", "Newsreader Variable", "400"),
  "newsreader-italic": font("Serif", "Newsreader Italic", "Newsreader Variable", "italic 400"),
  young: font("Serif", "Young", "Young Serif"),
  gloock: font("Serif", "Gloock", "Gloock"),
  yeseva: font("Serif", "Yeseva", "Yeseva One"),
  italiana: font("Serif", "Italiana", "Italiana"),
  hanken: font("Sans", "Hanken", "Hanken Grotesk Variable", "500"),
  "hanken-bold": font("Sans", "Hanken Bold", "Hanken Grotesk Variable", "700"),
  tight: font("Sans", "Tight Bold", "Inter Tight Variable", "700"),
  "tight-medium": font("Sans", "Tight", "Inter Tight Variable", "500"),
  space: font("Sans", "Space", "Space Grotesk Variable", "500"),
  syne: font("Sans", "Syne", "Syne Variable", "700"),
  archivo: font("Sans", "Archivo Wide", "Archivo Variable", "750 expanded"),
  anton: font("Loud", "Anton", "Anton"),
  shoulders: font("Loud", "Shoulders", "Big Shoulders Variable", "800"),
  anybody: font("Loud", "Anybody", "Anybody Variable", "800 extra-expanded"),
  shrikhand: font("Loud", "Shrikhand", "Shrikhand"),
  bagel: font("Loud", "Bagel", "Bagel Fat One"),
  caveat: font("Hand", "Caveat", "Caveat Variable", "600"),
  reenie: font("Hand", "Reenie", "Reenie Beanie"),
  homemade: font("Hand", "Homemade", "Homemade Apple"),
  pinyon: font("Hand", "Pinyon", "Pinyon Script"),
  madi: font("Hand", "Ms Madi", "Ms Madi"),
  mono: font("Mono", "DM Mono", "DM Mono"),
  courier: font("Mono", "Courier", "Courier Prime"),
};

export function cssFont(id: string, size: number): string {
  const { style, family } = FONTS[id] ?? FONTS.hanken!;

  return `${style} ${size}px "${family}", sans-serif`;
}

/** Without this, a canvas would draw the first text in another font. */
export async function loadFonts(texts: { font: string; text: string }[]): Promise<void> {
  await Promise.all(
    texts.map(({ font: id, text }) => document.fonts.load(cssFont(id, 40), text).catch(() => [])),
  );
}
