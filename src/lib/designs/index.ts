import { blank } from "./blank";
import { issue, loud } from "./bold";
import { contact, stills } from "./film";
import {
  arches,
  checkers,
  collage,
  contactGrid,
  editorial,
  panorama,
  pinned,
  poster,
  stamps,
  swiss,
  wall,
  whole,
} from "./grids";
import type { Design, GridDesign, Look } from "./kit";
import { booth, lowercase, midnight, numbers, receipt } from "./mono";
import { instants, postcards, scrapbook } from "./paper";
import { gallery, index, longview } from "./quiet";
import { atelier, chronicle, cinema, daybook, monograph, runway, zine } from "./studio";

/** The first one is what people see when they add their first photos. */
export const DESIGNS: Design[] = [
  lowercase,
  midnight,
  atelier,
  monograph,
  cinema,
  zine,
  runway,
  receipt,
  gallery,
  daybook,
  chronicle,
  booth,
  issue,
  numbers,
  longview,
  scrapbook,
  contact,
  instants,
  stills,
  index,
  loud,
  postcards,
];

/** The designs for the profile grid. */
export const GRIDS: GridDesign[] = [
  whole,
  collage,
  panorama,
  swiss,
  editorial,
  arches,
  contactGrid,
  stamps,
  checkers,
  pinned,
  poster,
  wall,
];

const BY_ID = new Map<string, Look>(
  [...DESIGNS, ...GRIDS, blank].map((design) => [design.id, design]),
);
const GRID_BY_ID = new Map<string, GridDesign>(GRIDS.map((design) => [design.id, design]));

export const gridOf = (id: string): GridDesign | undefined => GRID_BY_ID.get(id);

/** What people see first, for this number of photos. A link can ask for a design, but only for one of the same kind. */
export const firstDesign = (isGrid: boolean, photos: number, asked?: string): string => {
  const own = isGrid ? GRIDS : DESIGNS;
  const usual = isGrid ? (photos === 1 ? whole : collage) : DESIGNS[0]!;

  return (own.find(({ id }) => id === asked) ?? usual).id;
};

export const designOf = (id: string): Look => BY_ID.get(id) ?? DESIGNS[0]!;

export { BLANK_SLIDES, blank } from "./blank";
export { plan, planGrid } from "./plan";
export { followPhoto, whenOf } from "./kit";
