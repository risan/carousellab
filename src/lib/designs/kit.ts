import { cropLoss, focusOf } from "../focus";
import { WIDTH } from "../formats";
import { innerRect } from "../frames";
import { formatExif } from "../photos";
import { newId } from "../random";
import type {
  BackdropKind,
  FrameKind,
  Layer,
  MarkKind,
  MarkLayer,
  Paint,
  PhotoLayer,
  PhotoMeta,
  PhotoPart,
  TextLayer,
} from "../types";
import type { PaletteId } from "../palettes";

/** Something that depends on the photo in a frame. Its value is known when the photos are matched to the frames. */
interface Caption {
  slot: number;
  remark: string;
}

interface Contrast {
  slot: number;
  part: PhotoPart;
}

type PhotoOptions = Partial<Pick<PhotoLayer, "frame" | "rot" | "shadow" | "scrim">>;
type TextOptions = Partial<Omit<TextLayer, "id" | "type" | "text" | "x" | "y" | "w" | "color">> & {
  color?: Paint | Contrast;
};
type MarkOptions = Partial<Pick<MarkLayer, "rot" | "color">>;

type Draft =
  | (Omit<PhotoLayer, "id" | "photo" | "fx" | "fy" | "zoom"> & { slot: number })
  | (Omit<TextLayer, "id" | "text" | "color"> & {
      text: string | Caption;
      color: Paint | Contrast;
    })
  | Omit<MarkLayer, "id">;

/** A part of a design: some slides that hold a fixed number of photos. */
export interface Spread {
  slides: number;
  photos: number;
  /** Places count from the left edge of the first of its slides. */
  draw: (kit: Kit) => void;
}

/** What every design has. */
export interface Look {
  id: string;
  name: string;
  /** A few words for the list of designs. */
  mood: string;
  palette: PaletteId;
  backdrop: BackdropKind;
  film: string;
  /** Fonts for text that people add: one for titles, one for small text. */
  fonts: [title: string, small: string];
  frame: FrameKind;
  titles: string[];
  /** Small remarks that fit any photo. They stand where a date would be when the photos have none. */
  remarks: string[];
}

export interface Design extends Look {
  covers: Spread[];
  spreads: Spread[];
}

/** A design for one picture over the profile grid. */
export interface GridDesign extends Look {
  /** Gets the shapes of all photos (width divided by height), and never makes more frames than there are photos. */
  draw: (kit: Kit, shapes: number[]) => void;
}

export const spread = (slides: number, photos: number, draw: Spread["draw"]): Spread => ({
  slides,
  photos,
  draw,
});

export interface Words {
  title: string;
  /** When the photos were taken, such as "June 2026". */
  when: string;
  remarks: string[];
}

const day = new Intl.DateTimeFormat("en", { day: "numeric", month: "long", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en", { month: "long", year: "numeric", timeZone: "UTC" });

export function whenOf(photos: Pick<PhotoMeta, "date">[]): string {
  const dates = photos.flatMap(({ date }) => date ?? []).toSorted();

  if (dates.length === 0) {
    return "Undated";
  }

  const [first, last] = [new Date(dates[0]!), new Date(dates.at(-1)!)];

  if (first.getUTCFullYear() !== last.getUTCFullYear()) {
    return `${first.getUTCFullYear()} – ${last.getUTCFullYear()}`;
  }

  return month.formatRange(first, last);
}

/** "14 June" when the camera has saved the day, else a remark. */
const captionOf = (photo: PhotoMeta | undefined, remark: string): string =>
  photo?.date ? day.format(new Date(photo.date)) : remark;

/** Black or white, whichever is easier to read on this part of the photo. */
function contrastOf(photo: PhotoMeta | undefined, part: PhotoPart): Paint {
  const start = { top: 0, middle: 20, bottom: 40 }[part];
  // An empty frame is about as light as a normal photo.
  const area = photo?.light.slice(start, start + 24) ?? [0.5];

  return area.reduce((sum, light) => sum + light, 0) / area.length > 0.66 ? "#141414" : "#ffffff";
}

/** After a frame gets another photo: corrects its date, EXIF and colours, unless people have changed them. */
export function followPhoto(
  layers: Layer[],
  frame: string,
  before: PhotoMeta | undefined,
  after: PhotoMeta | undefined,
): void {
  const drop = new Set<string>();

  for (const layer of layers) {
    if (layer.type !== "text" || layer.follows?.frame !== frame) {
      continue;
    }

    const { remark, exif, part } = layer.follows;

    if (remark !== undefined && layer.text === captionOf(before, remark)) {
      layer.text = captionOf(after, remark);
    }

    if (exif) {
      const beforeStamp = formatExif(before?.exif);
      const afterStamp = formatExif(after?.exif);

      if (beforeStamp && layer.text === beforeStamp) {
        if (afterStamp) {
          layer.text = afterStamp;
        } else {
          drop.add(layer.id);
        }
      }
    }

    if (part && layer.color === contrastOf(before, part)) {
      layer.color = contrastOf(after, part);
    }
  }

  if (drop.size > 0) {
    for (let i = layers.length - 1; i >= 0; i--) {
      if (drop.has(layers[i]!.id)) {
        layers.splice(i, 1);
      }
    }
  }
}

/** Collects what a spread draws. The photos are matched to the frames afterwards, when their shapes are known. */
export class Kit {
  readonly W = WIDTH;
  private readonly drafts: Draft[] = [];
  private slots = 0;

  constructor(
    readonly H: number,
    readonly words: Words,
    /** How many photos and slides came before this spread. */
    readonly before: { photos: number; slides: number },
    readonly next: () => number,
  ) {}

  /** Adds a frame and returns its number in this spread. */
  photo(x: number, y: number, w: number, h: number, options: PhotoOptions = {}): number {
    this.drafts.push({
      type: "photo",
      x,
      y,
      w,
      h,
      rot: 0,
      frame: "none",
      shadow: false,
      ...options,
      slot: this.slots,
    });

    return this.slots++;
  }

  text(text: string | Caption, x: number, y: number, w: number, options: TextOptions): void {
    this.drafts.push({
      type: "text",
      text,
      x,
      y,
      w,
      rot: 0,
      font: "hanken",
      size: 30,
      color: "ink",
      align: "left",
      leading: 1.25,
      tracking: 0,
      caps: false,
      anchor: "top",
      lines: 0,
      ...options,
    });
  }

  /** Shrinks to fit, because people write titles of any length. */
  title(x: number, y: number, w: number, options: TextOptions): void {
    this.text(this.words.title, x, y, w, { role: "title", leading: 1, lines: 2, ...options });
  }

  mark(
    mark: MarkKind,
    x: number,
    y: number,
    w: number,
    h: number,
    options: MarkOptions = {},
  ): void {
    this.drafts.push({ type: "mark", mark, x, y, w, h, rot: 0, color: "accent", ...options });
  }

  caption(slot: number): Caption {
    return { slot, remark: this.remark(slot) };
  }

  remark(slot = 0): string {
    const { remarks } = this.words;

    return remarks[(this.before.photos + slot) % remarks.length]!;
  }

  number(slot: number): string {
    return String(this.before.photos + slot + 1).padStart(2, "0");
  }

  over(slot: number, part: PhotoPart): Contrast {
    return { slot, part };
  }

  private shapes(): number[] {
    return this.drafts.flatMap((draft) => {
      if (draft.type !== "photo") {
        return [];
      }

      const { w, h } = innerRect(draft.frame, draft.w, draft.h);

      return w / h;
    });
  }

  /** Swaps the photos inside of this spread so that upright photos get upright frames. */
  match(photos: PhotoMeta[]): { order: PhotoMeta[]; loss: number } {
    const shapes = this.shapes();
    const order = photos.slice(0, shapes.length);
    const lossOf = (slot: number, photo: PhotoMeta) => cropLoss(photo, shapes[slot]!);

    for (let improved = true; improved;) {
      improved = false;

      for (let a = 0; a < order.length; a++) {
        for (let b = a + 1; b < order.length; b++) {
          const now = lossOf(a, order[a]!) + lossOf(b, order[b]!);
          const swapped = lossOf(a, order[b]!) + lossOf(b, order[a]!);

          // Photos stay in their order unless a swap really helps.
          if (swapped < now - 0.1) {
            [order[a], order[b]] = [order[b]!, order[a]!];
            improved = true;
          }
        }
      }
    }

    const loss = order.reduce((sum, photo, slot) => sum + lossOf(slot, photo), 0) / order.length;

    return { order, loss };
  }

  /** The finished layers, moved to their place on the carousel. */
  layers(photos: PhotoMeta[]): Layer[] {
    const shapes = this.shapes();
    const frames = photos.map(() => newId());

    return this.drafts.map((draft): Layer => {
      const place = { id: newId(), x: draft.x + this.before.slides * WIDTH };

      if (draft.type === "photo") {
        const { slot, ...rest } = draft;
        const photo = photos[slot]!;

        return {
          ...rest,
          ...place,
          id: frames[slot]!,
          photo: photo.id,
          ...focusOf(photo, shapes[slot]!),
          zoom: 1,
        };
      }

      if (draft.type === "text") {
        const { text, color } = draft;
        const caption = typeof text === "string" ? undefined : text;
        const contrast = typeof color === "string" ? undefined : color;
        const slot = caption?.slot ?? contrast?.slot;

        return {
          ...draft,
          ...place,
          text: caption ? captionOf(photos[caption.slot], caption.remark) : (text as string),
          color: contrast ? contrastOf(photos[contrast.slot], contrast.part) : (color as Paint),
          ...(slot !== undefined && {
            follows: { frame: frames[slot]!, remark: caption?.remark, part: contrast?.part },
          }),
        };
      }

      return { ...draft, ...place };
    });
  }
}
