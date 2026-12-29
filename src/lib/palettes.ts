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
  alabaster: { name: "Alabaster", colors: palette("#f7f3eb", "#221d18", "#b84a27", "#e8dfd0") },
  plaster: { name: "Plaster", colors: palette("#edebe6", "#24211e", "#a2542f", "#d8d3c9") },
  sandstone: { name: "Sandstone", colors: palette("#efe4d4", "#2e1f16", "#c84b28", "#dfd0b8") },
  newsstand: { name: "Newsstand", colors: palette("#ffffff", "#111111", "#e2231a", "#e8e8e4") },
  sage: { name: "Sage", colors: palette("#e4e9e1", "#1b2f23", "#c25937", "#cfd8ca") },
  slate: { name: "Nordic slate", colors: palette("#e7ecf0", "#162330", "#c96e2c", "#d3dde6") },
  blush: { name: "Editorial rose", colors: palette("#f5e6e8", "#3d1220", "#b83244", "#e5cfd3") },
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
  matcha: { name: "Matcha", colors: palette("#243829", "#f4efe4", "#e6b84c", "#354f3b") },
  forest: { name: "Forest", colors: palette("#11382b", "#f6efdf", "#f2a3b3", "#225441") },
  navy: { name: "Midnight blue", colors: palette("#122036", "#f6f1e7", "#e88c58", "#223654") },
  burgundy: { name: "Bordeaux", colors: palette("#4a1320", "#f9efe4", "#e59a7a", "#662030") },
  grape: { name: "Grape", colors: palette("#3b1238", "#fbe5ee", "#ff8a5c", "#5d2857") },
  cocoa: { name: "Cocoa", colors: palette("#38231b", "#f8e8d6", "#ec8d5d", "#573a2f") },
  espresso: { name: "Espresso", colors: palette("#1e1612", "#f3eadf", "#d98a47", "#342721") },
  ink: { name: "Ink", colors: palette("#0f1012", "#f5f3ee", "#f0c75e", "#2a2c31") },
  darkroom: { name: "Darkroom", colors: palette("#0c0a0a", "#f3efe9", "#ea3a2c", "#2c2625") },
} satisfies Record<string, { name: string; colors: Palette }>;

export type PaletteId = keyof typeof PALETTES;

/** Designs in black and white stay like that when people shuffle. */
export const MONO: PaletteId[] = ["mono", "noir", "fog"];
