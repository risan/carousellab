import type { Palette } from "./types";

const palette = (paper: string, ink: string, accent: string, soft: string): Palette => ({
  paper,
  ink,
  accent,
  soft,
});

export const PALETTES = {
  mono: { name: "Black on white", colors: palette("#ffffff", "#0a0a0a", "#0a0a0a", "#ececec") },
  noir: { name: "White on black", colors: palette("#0a0a0a", "#ffffff", "#ffffff", "#262626") },
  fog: { name: "Black on grey", colors: palette("#e4e4e2", "#0a0a0a", "#0a0a0a", "#cfcfcc") },
  plaster: { name: "Plaster", colors: palette("#edebe6", "#24211e", "#a2542f", "#d8d3c9") },
  newsstand: { name: "Newsstand", colors: palette("#ffffff", "#111111", "#e2231a", "#e8e8e4") },
  sorbet: { name: "Sorbet", colors: palette("#fbd0da", "#6b0f24", "#ee3b2b", "#fff0ec") },
  lido: { name: "Lido", colors: palette("#cfe9e8", "#0d3c45", "#fb6542", "#fff3dc") },
  butter: { name: "Butter", colors: palette("#ffe28a", "#2b2118", "#d8432a", "#fff6d8") },
  sky: { name: "Sky", colors: palette("#cbdef3", "#1a2a4d", "#e5432d", "#f4f9fe") },
  lilac: { name: "Lilac", colors: palette("#dbd0f6", "#2c1b57", "#f4582f", "#f5f0ff") },
  mint: { name: "Mint", colors: palette("#c9e8cf", "#143a2b", "#e63e6d", "#f0faf0") },
  tide: { name: "Tide", colors: palette("#f2f5f8", "#171c26", "#2f55d4", "#dbe4ef") },
  clay: { name: "Clay", colors: palette("#b94726", "#fff4e6", "#ffc46b", "#d9764f") },
  marigold: { name: "Marigold", colors: palette("#f6a723", "#2b1608", "#a81e2d", "#ffd382") },
  olive: { name: "Olive", colors: palette("#666a34", "#f9f4df", "#f6ba47", "#83874c") },
  cobalt: { name: "Cobalt", colors: palette("#1d41de", "#fbf7ea", "#ffb0c6", "#1732ac") },
  forest: { name: "Forest", colors: palette("#11382b", "#f6efdf", "#f2a3b3", "#225441") },
  grape: { name: "Grape", colors: palette("#3b1238", "#fbe5ee", "#ff8a5c", "#5d2857") },
  cocoa: { name: "Cocoa", colors: palette("#38231b", "#f8e8d6", "#ec8d5d", "#573a2f") },
  ink: { name: "Ink", colors: palette("#0f1012", "#f5f3ee", "#f0c75e", "#2a2c31") },
  darkroom: { name: "Darkroom", colors: palette("#0c0a0a", "#f3efe9", "#ea3a2c", "#2c2625") },
} satisfies Record<string, { name: string; colors: Palette }>;

export type PaletteId = keyof typeof PALETTES;

/** Designs in black and white stay like that when people shuffle. */
export const MONO: PaletteId[] = ["mono", "noir", "fog"];
