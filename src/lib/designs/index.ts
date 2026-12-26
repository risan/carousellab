import { afterglow, ribbon, riviera } from "./bright";
import { issue, loud, tiles } from "./bold";
import { contact, stills } from "./film";
import type { Design } from "./kit";
import { instants, postcards, scrapbook } from "./paper";
import { gallery, haze, index, longview } from "./quiet";

/** The first one is what people see when they add their first photos. */
export const DESIGNS: Design[] = [
  scrapbook,
  gallery,
  issue,
  ribbon,
  longview,
  instants,
  loud,
  contact,
  riviera,
  haze,
  postcards,
  stills,
  tiles,
  afterglow,
  index,
];

export const designOf = (id: string): Design =>
  DESIGNS.find((design) => design.id === id) ?? DESIGNS[0]!;

export { plan } from "./plan";
export { followPhoto, whenOf, type Design } from "./kit";
