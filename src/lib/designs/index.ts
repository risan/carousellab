import { afterglow, ribbon, riviera } from "./bright";
import { issue, loud, tiles } from "./bold";
import { contact, stills } from "./film";
import { checkers, collage, pinned, poster, wall, whole } from "./grids";
import type { Design, GridDesign, Look } from "./kit";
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

/** The designs for the profile grid. */
export const GRIDS: GridDesign[] = [whole, collage, checkers, pinned, poster, wall];

export const gridOf = (id: string): GridDesign | undefined =>
  GRIDS.find((design) => design.id === id);

/** What people see first, for this number of photos. */
export const firstDesign = (isGrid: boolean, photos: number): string =>
  (isGrid ? (photos === 1 ? whole : collage) : DESIGNS[0]!).id;

export const designOf = (id: string): Look =>
  [...DESIGNS, ...GRIDS].find((design) => design.id === id) ?? DESIGNS[0]!;

export { plan, planGrid } from "./plan";
export { followPhoto, whenOf } from "./kit";
