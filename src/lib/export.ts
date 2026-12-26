import { zip } from "fflate";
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

/** Draws all slides in full size, one after the other. Large photos only stay in memory while a slide needs them. */
export async function exportSlides(
  doc: Doc,
  photos: Map<string, Photo>,
  { type, scale }: ExportOptions,
  onProgress: (done: number) => void,
): Promise<Blob[]> {
  const layers = doc.layers.filter((layer) => layer.type === "photo");
  const sides = new Map<string, number>();

  for (const layer of layers) {
    const photo = layer.photo && photos.get(layer.photo);

    if (photo) {
      const key = keyOf(doc, layer);
      sides.set(key, Math.max(sides.get(key) ?? 0, neededSide(layer, photo.meta, scale)));
    }
  }

  const make = (photo: Photo, film: string, side: number) =>
    film ? developPhoto(photo.blob, photo.meta.id, film, doc.film, side) : decode(photo.blob, side);
  const first = doc.backdrop === "blur" && photos.get(doc.photos[0]!);
  // Made once. With another picture halfway, the background would not go on from slide to slide.
  const backdrop = first ? await make(first, doc.film.id, PREVIEW) : undefined;
  const ready = new Map<string, ImageBitmap>();
  const slides: Blob[] = [];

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

        if (!photo || ready.has(key)) {
          continue;
        }

        ready.set(key, await make(photo, filmOf(doc, layer), Math.ceil(sides.get(key)!)));
      }

      const canvas = document.createElement("canvas");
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
      slides.push(await toBlob(canvas, type));
      canvas.width = 0;
      onProgress(slide + 1);
    }
  } finally {
    backdrop?.close();

    for (const bitmap of ready.values()) {
      bitmap.close();
    }
  }

  return slides;
}

export function toBlob(
  canvas: HTMLCanvasElement,
  type: "jpeg" | "png",
  quality = 0.95,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) =>
        blob ? resolve(blob) : reject(new Error("The browser could not save the picture.")),
      `image/${type}`,
      quality,
    );
  });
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

export async function zipFiles(files: File[]): Promise<Blob> {
  const entries = await Promise.all(
    files.map(async (file) => [file.name, new Uint8Array(await file.arrayBuffer())] as const),
  );

  return new Promise((resolve, reject) => {
    // Pictures are packed already, so packing them again only takes time.
    zip(Object.fromEntries(entries), { level: 0 }, (error, data) => {
      if (error) {
        reject(error);
      } else {
        resolve(new Blob([data as Uint8Array<ArrayBuffer>], { type: "application/zip" }));
      }
    });
  });
}

export function download(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 60_000);
}
