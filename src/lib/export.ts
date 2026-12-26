import { Zip, ZipPassThrough } from "fflate";
import { toBlob } from "./canvas";
import { PREVIEW, developPhoto } from "./darkroom";
import { WIDTH, heightOf } from "./formats";
import { innerRect } from "./frames";
import { boundsOf } from "./geometry";
import { decode, type Photo } from "./photos";
import { drawPart, filmOf } from "./render";
import type { Doc, PhotoLayer, PhotoMeta } from "./types";

export interface ExportOptions {
  type: "jpeg" | "png";
  /** 1 is 1080 pixels wide, the most that Instagram shows. */
  scale: 1 | 2;
}

const keyOf = (doc: Doc, layer: PhotoLayer) => `${layer.photo}|${filmOf(doc, layer)}`;

/** The size a photo needs, so that no frame shows it larger than it is. */
function neededSide(layer: PhotoLayer, photo: Pick<PhotoMeta, "w" | "h">, scale: number): number {
  const inner = innerRect(layer.frame, layer.w, layer.h);
  const cover = Math.max(inner.w / photo.w, inner.h / photo.h) * layer.zoom * scale;

  return Math.min(1, cover) * Math.max(photo.w, photo.h);
}

const isOn = (layer: PhotoLayer, slide: number) => {
  const { x, w } = boundsOf(layer);

  return x < (slide + 1) * WIDTH && x + w > slide * WIDTH;
};

export interface Slide {
  blob: Blob;
  /** A small JPEG to show on the screen. All slides in full size would fill the memory of a phone. */
  preview: Blob;
}

/** Draws all slides in full size, one after the other. Large photos only stay in memory while a slide needs them. */
export async function exportSlides(
  doc: Doc,
  photos: ReadonlyMap<string, Photo>,
  { type, scale }: ExportOptions,
  onProgress: (done: number) => void,
  signal: AbortSignal,
): Promise<Slide[]> {
  const layers = doc.layers.filter((layer) => layer.type === "photo");
  const sides = new Map<string, number>();

  for (const layer of layers) {
    const photo = layer.photo && photos.get(layer.photo);

    if (photo) {
      const key = keyOf(doc, layer);
      sides.set(key, Math.max(sides.get(key) ?? 0, neededSide(layer, photo.meta, scale)));
    }
  }

  const make = async (photo: Photo, film: string, side: number) => {
    signal.throwIfAborted();

    return film
      ? developPhoto(photo.blob, photo.meta.id, film, doc.film, side)
      : decode(photo.blob, side);
  };
  const first = doc.backdrop === "blur" && photos.get(doc.photos[0]!);
  // Made once. With another picture halfway, the background would not go on from slide to slide.
  const backdrop = first ? await make(first, doc.film.id, PREVIEW) : undefined;
  const ready = new Map<string, ImageBitmap>();
  const slides: Slide[] = [];
  const canvas = document.createElement("canvas");
  const small = document.createElement("canvas");

  try {
    for (let slide = 0; slide < doc.slides; slide++) {
      const here = new Map(
        layers.filter((layer) => isOn(layer, slide)).map((layer) => [keyOf(doc, layer), layer]),
      );

      for (const [key, bitmap] of ready) {
        if (!here.has(key)) {
          bitmap.close();
          ready.delete(key);
        }
      }

      for (const [key, layer] of here) {
        const photo = layer.photo && photos.get(layer.photo);

        if (photo && !ready.has(key)) {
          ready.set(key, await make(photo, filmOf(doc, layer), Math.ceil(sides.get(key)!)));
        }
      }

      // A new size also makes the canvas empty.
      canvas.width = WIDTH * scale;
      canvas.height = heightOf(doc) * scale;
      const context = canvas.getContext("2d", { alpha: false });

      if (!context) {
        throw new Error("Your browser has no memory left for pictures of this size.");
      }

      drawPart(
        context,
        doc,
        { get: (photo, film) => ready.get(`${photo}|${film}`), small: () => backdrop },
        { from: slide, scale },
      );
      small.width = 240;
      small.height = Math.round((240 * canvas.height) / canvas.width);
      const smallContext = small.getContext("2d")!;
      smallContext.imageSmoothingQuality = "high";
      smallContext.drawImage(canvas, 0, 0, small.width, small.height);
      slides.push({
        blob: await toBlob(canvas, type),
        preview: await toBlob(small, "jpeg", 0.85),
      });
      signal.throwIfAborted();
      onProgress(slide + 1);
    }
  } finally {
    // Safari keeps the memory of a canvas for a long time, unless it has no size.
    canvas.width = 0;
    small.width = 0;
    backdrop?.close();

    for (const bitmap of ready.values()) {
      bitmap.close();
    }
  }

  return slides;
}

/** File names that sort in the order of the slides on every device. */
export function nameFiles(title: string, slides: Blob[]): File[] {
  const base =
    title
      .normalize("NFKD")
      .replace(/[^\w\s-]/g, "")
      .trim()
      .replace(/\s+/g, "-")
      .toLowerCase() || "carousel";

  return slides.map((blob, i) => {
    const extension = blob.type === "image/png" ? "png" : "jpg";

    return new File([blob], `${base}-${String(i + 1).padStart(2, "0")}.${extension}`, {
      type: blob.type,
    });
  });
}

/** Puts the files into one, reading them one at a time. Pictures are packed already, so they are only stored. */
export async function zipFiles(files: File[]): Promise<Blob> {
  const parts: Blob[] = [];
  const zip = new Zip((error, data) => {
    if (error) {
      throw error;
    }

    // As a blob, the browser can keep it on the disk.
    parts.push(new Blob([data as Uint8Array<ArrayBuffer>]));
  });

  for (const file of files) {
    const entry = new ZipPassThrough(file.name);
    zip.add(entry);
    entry.push(new Uint8Array(await file.arrayBuffer()), true);
  }

  zip.end();

  return new Blob(parts, { type: "application/zip" });
}

export function download(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
