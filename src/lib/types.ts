/** The four jobs a colour can have. Layers name the job, so one palette change recolours the whole carousel. */
export type Role = "paper" | "ink" | "accent" | "soft";
/** A role, or a fixed colour such as "#ffffff". */
export type Paint = Role | (string & {});
export type Palette = Record<Role, string>;

export type FormatId = "portrait" | "tall" | "square" | "story";

export type FrameKind =
  | "none"
  | "round"
  | "arch"
  | "oval"
  | "print"
  | "mat"
  | "instant"
  | "stamp"
  | "torn"
  | "keyline"
  | "film";

export type MarkKind =
  | "circle"
  | "underline"
  | "doubleUnderline"
  | "squiggle"
  | "scribble"
  | "arrow"
  | "curvedArrow"
  | "loop"
  | "swirl"
  | "rays"
  | "heart"
  | "star"
  | "asterisk"
  | "flower"
  | "leaf"
  | "crown"
  | "sun"
  | "smile"
  | "spiral"
  | "bow"
  | "quotes"
  | "sprig"
  | "bracket"
  | "cross"
  | "check"
  | "brush"
  | "highlighter"
  | "sparkle"
  | "twinkle"
  | "burst"
  | "badge"
  | "petals"
  | "clover"
  | "crescent"
  | "diamond"
  | "hourglass"
  | "sunburst"
  | "viewfinder"
  | "crosshair"
  | "pointer"
  | "dotted"
  | "disc"
  | "ring"
  | "target"
  | "half"
  | "arch"
  | "pill"
  | "block"
  | "line"
  | "checker"
  | "globe"
  | "tape"
  | "scrap"
  | "note"
  | "tag"
  | "ticket"
  | "paperclip"
  | "postmark"
  | "stampFrame"
  | "polaroid"
  | "seal"
  | "barcode"
  | "filmstrip"
  | "clip"
  | "string";

export type BackdropKind =
  | "plain"
  | "paper"
  | "flecks"
  | "fibres"
  | "linen"
  | "crumple"
  | "torn"
  | "wash"
  | "grid"
  | "graph"
  | "ruled"
  | "notebook"
  | "crosses"
  | "pinstripe"
  | "columns"
  | "flow"
  | "dots"
  | "halftone"
  | "checks"
  | "gingham"
  | "stripes"
  | "diagonal"
  | "terrazzo"
  | "blocks"
  | "circles"
  | "arches"
  | "split"
  | "contours"
  | "ribbon"
  | "waves"
  | "hills"
  | "glow"
  | "blur";

/** Places are in pixels of a slide that is 1080 wide. The x axis runs on over all slides. */
interface Box {
  id: string;
  x: number;
  y: number;
  w: number;
  /** Turned around the middle, in degrees. */
  rot: number;
  /** From 0 to 1. Without it, nothing shines through. */
  opacity?: number;
  /** Cannot be chosen or moved on the slide, only in the list of layers. */
  locked?: boolean;
}

export interface PhotoAdjust {
  /** -50 to 50. */
  exposure?: number;
  /** -50 to 50. */
  contrast?: number;
  /** -50 to 50 (negative is cooler, positive is warmer). */
  warmth?: number;
}

export interface PhotoLayer extends Box {
  type: "photo";
  h: number;
  /** Empty while no photo is in the frame. */
  photo: string | null;
  frame: FrameKind;
  /** Which part of the photo shows when it is larger than the frame, from 0 to 1. */
  fx: number;
  fy: number;
  zoom: number;
  shadow: boolean;
  /** Fill crops to cover the frame; fit shows the whole photo inside the frame. */
  fit?: "cover" | "contain";
  flipX?: boolean;
  flipY?: boolean;
  adjust?: PhotoAdjust;
  /** A darker edge that keeps text on the photo readable. */
  scrim?: "top" | "bottom";
  /** Another film than the rest of the carousel. An empty string means no film. */
  film?: string;
}

export type PhotoPart = "top" | "middle" | "bottom";

export interface TextLayer extends Box {
  type: "text";
  text: string;
  font: string;
  size: number;
  color: Paint;
  align: "left" | "center" | "right";
  leading: number;
  /** Space between letters, as a share of the size. */
  tracking: number;
  caps: boolean;
  /** Which edge of the text stays at y when the number of lines changes. */
  anchor: "top" | "bottom";
  /** The text gets smaller until it fits in this many lines. Zero lets it grow freely. */
  lines: number;
  /** Optional pill/box fill behind the text for readability over busy photos. */
  bg?: Paint;
  /** Subtle drop shadow for legibility over bright or detailed photos. */
  shadow?: boolean;
  /** Titles follow the title field, also when the design changes. */
  role?: "title";
  /** Which frame the design wrote this for, and what depends on the photo in it. */
  follows?: {
    frame: string;
    /** The text is the day of the photo. This stands there when the photo has none. */
    remark?: string;
    /** The text tracks the formatted EXIF camera stamp of the photo. */
    exif?: boolean;
    /** The colour is readable on this part of the photo. */
    part?: PhotoPart;
  };
}

export interface MarkLayer extends Box {
  type: "mark";
  h: number;
  mark: MarkKind;
  color: Paint;
}

export type Layer = PhotoLayer | TextLayer | MarkLayer;

export interface FilmChoice {
  /** An empty string means no film. */
  id: string;
  strength: number;
  grain: number;
}

export interface Doc {
  version: 1;
  id: string;
  title: string;
  design: string;
  seed: number;
  format: FormatId;
  slides: number;
  /**
   * Only for a picture over the profile grid: how many rows of posts it has. Each slide is then a column of the grid, and
   * the format is not used.
   */
  rows?: number;
  palette: Palette;
  backdrop: BackdropKind;
  film: FilmChoice;
  layers: Layer[];
  /** All photos of the project, in their order, also those that are in no frame. */
  photos: string[];
  /** The title or the film was chosen by hand, so another design keeps it. */
  ownTitle: boolean;
  ownFilm: boolean;
  /** Something was moved or changed by hand, so new photos go to the end instead of into a new layout. */
  touched: boolean;
  updated: number;
}

export interface PhotoExif {
  camera?: string;
  lens?: string;
  focal?: string;
  aperture?: string;
  shutter?: string;
  iso?: number;
}

export interface PhotoMeta {
  id: string;
  name: string;
  w: number;
  h: number;
  /** The day it was taken, such as 2026-06-14. */
  date?: string;
  /** Camera settings read from the file's EXIF header. */
  exif?: PhotoExif;
  /** How light the photo is, from 0 to 1, in 8 x 8 parts. */
  light: number[];
  /** How much there is to see in each of 16 columns and 16 rows. */
  columns: number[];
  rows: number[];
  colors: string[];
}
