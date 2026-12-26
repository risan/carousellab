import type { PhotoMeta } from "../../src/lib/types";

/** A photo of this size with its subject in the middle. */
export const photo = (id: string, [w, h]: readonly [number, number]): PhotoMeta => ({
  id,
  name: `${id}.jpg`,
  w,
  h,
  light: Array.from({ length: 64 }, () => 0.5),
  columns: Array.from({ length: 16 }, (_, i) => (i === 8 ? 5 : 1)),
  rows: Array.from({ length: 16 }, (_, i) => (i === 8 ? 5 : 1)),
  colors: ["#336699", "#cc8844", "#eeeeee"],
});
