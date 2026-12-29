import { toBlob } from "./canvas";
import { mainColors } from "./color";
import { newId } from "./random";
import type { PhotoExif, PhotoMeta } from "./types";

export interface Photo {
  meta: PhotoMeta;
  blob: Blob;
  /** A small JPEG for lists. Decoding all large photos for a list would take too much memory. */
  thumb: Blob;
}

/** What browsers can draw themselves. Other files go through the decoders of Film Lab first. */
async function readable(file: File): Promise<{ blob: Blob; bitmap: ImageBitmap }> {
  try {
    return { blob: file, bitmap: await createImageBitmap(file) };
  } catch {
    const { develop } = await import("@risan/filmlab");
    const blob = await develop(
      file,
      { strength: 0, grain: 0, halation: 0, softness: 0 },
      { longSide: 4096, quality: 95 },
    );

    return { blob, bitmap: await createImageBitmap(blob) };
  }
}

export function formatShutter(seconds: number): string | undefined {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return undefined;
  }

  if (seconds < 0.5) {
    const denom = Math.max(2, Math.round(1 / seconds));

    if (Math.abs(1 / denom - seconds) / seconds <= 0.04) {
      return `1/${denom}s`;
    }
  }

  const rounded = Number(seconds.toFixed(seconds < 1 ? 2 : 1));

  return `${rounded}s`;
}

function cleanCamera(make?: unknown, model?: unknown): string | undefined {
  const m = typeof make === "string" ? make.trim() : "";
  const mod = typeof model === "string" ? model.trim() : "";

  if (!m && !mod) {
    return undefined;
  }

  if (!m) {
    return mod;
  }

  if (!mod) {
    return m;
  }

  return mod.toLowerCase().startsWith(m.toLowerCase()) ? mod : `${m} ${mod}`;
}

export function formatExif(exif?: PhotoExif): string {
  if (!exif) {
    return "";
  }

  const lens = exif.lens?.trim();
  const escapedFocal = exif.focal?.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // Deduplicate only standalone prime focal lengths, never zoom ranges like 24-70mm or 18-135mm.
  const hasFocalInLens = Boolean(
    lens &&
    escapedFocal &&
    !/\d+\s*[-–]\s*\d+\s*mm/i.test(lens) &&
    new RegExp(`(?<![\\d-])${escapedFocal}(?!\\s*[-–])`, "i").test(lens),
  );
  const parts = [
    exif.camera,
    lens,
    hasFocalInLens ? undefined : exif.focal,
    exif.aperture,
    exif.shutter,
    exif.iso ? `ISO ${exif.iso}` : undefined,
  ].filter(Boolean);

  return parts.join(" · ");
}

export async function readMetadata(file: Blob): Promise<{ date?: string; exif?: PhotoExif }> {
  try {
    const { parse } = await import("exifr");
    const raw = (await parse(file, [
      "DateTimeOriginal",
      "Make",
      "Model",
      "LensModel",
      "FocalLength",
      "FNumber",
      "ExposureTime",
      "ISO",
    ])) as Record<string, unknown> | undefined;

    if (!raw) {
      return {};
    }

    let date: string | undefined;
    const taken = raw.DateTimeOriginal;

    if (taken instanceof Date && !Number.isNaN(taken.getTime())) {
      const parts = [taken.getFullYear(), taken.getMonth() + 1, taken.getDate()];
      date = parts.map((part) => String(part).padStart(2, "0")).join("-");
    }

    const camera = cleanCamera(raw.Make, raw.Model);
    const lens = typeof raw.LensModel === "string" ? raw.LensModel.trim() || undefined : undefined;
    const focal =
      typeof raw.FocalLength === "number" && raw.FocalLength > 0
        ? `${Math.round(raw.FocalLength)}mm`
        : undefined;
    const aperture =
      typeof raw.FNumber === "number" && raw.FNumber > 0
        ? `f/${Number(raw.FNumber.toFixed(1))}`
        : undefined;
    const shutter =
      typeof raw.ExposureTime === "number" ? formatShutter(raw.ExposureTime) : undefined;
    const iso = typeof raw.ISO === "number" && raw.ISO > 0 ? Math.round(raw.ISO) : undefined;
    const exif: PhotoExif = {
      ...(camera && { camera }),
      ...(lens && { lens }),
      ...(focal && { focal }),
      ...(aperture && { aperture }),
      ...(shutter && { shutter }),
      ...(iso && { iso }),
    };

    return {
      ...(date && { date }),
      ...(Object.keys(exif).length > 0 && { exif }),
    };
  } catch {
    return {};
  }
}

const SIZE = 64;

/** What the designs need to know about a photo: where it is light, where there is something to see, its colours. */
export function look(
  pixels: Uint8ClampedArray,
): Pick<PhotoMeta, "light" | "columns" | "rows" | "colors"> {
  const gray = new Float32Array(SIZE * SIZE);
  const light = Array.from({ length: 64 }, () => 0);
  const columns = Array.from({ length: 16 }, () => 0);
  const rows = Array.from({ length: 16 }, () => 0);

  for (let i = 0; i < gray.length; i++) {
    gray[i] =
      (0.299 * pixels[i * 4]! + 0.587 * pixels[i * 4 + 1]! + 0.114 * pixels[i * 4 + 2]!) / 255;
    light[(Math.floor(i / SIZE / 8) * 8 + Math.floor((i % SIZE) / 8)) | 0]! += gray[i]! / 64;
  }

  for (let y = 1; y < SIZE; y++) {
    for (let x = 1; x < SIZE; x++) {
      const i = y * SIZE + x;
      const [r, g, b] = [pixels[i * 4]!, pixels[i * 4 + 1]!, pixels[i * 4 + 2]!];
      const change = Math.abs(gray[i]! - gray[i - 1]!) + Math.abs(gray[i]! - gray[i - SIZE]!);
      // People and warm or strong colours are what a photo is mostly about.
      const strong = (Math.max(r, g, b) - Math.min(r, g, b)) / 255;
      const warm = r > 95 && r > g && g > b && r - b > 30 ? 0.12 : 0;
      const weight = change + warm * strong + 0.01;
      columns[x >> 2]! += weight;
      rows[y >> 2]! += weight;
    }
  }

  const round = (values: number[]) => values.map((value) => Math.round(value * 1000) / 1000);

  return {
    light: round(light),
    columns: round(columns),
    rows: round(rows),
    colors: mainColors(pixels),
  };
}

/** The size of the small picture. */
export function thumbSize({ w, h }: Pick<PhotoMeta, "w" | "h">): { width: number; height: number } {
  const scale = Math.min(1, 260 / Math.max(w, h));

  return { width: Math.max(1, Math.round(w * scale)), height: Math.max(1, Math.round(h * scale)) };
}

/** Reads one photo. It fails for a file that is no picture. */
export async function readPhoto(file: File): Promise<Photo> {
  const [{ blob, bitmap }, metadata] = await Promise.all([readable(file), readMetadata(file)]);
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.imageSmoothingQuality = "high";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, SIZE, SIZE);
  context.drawImage(bitmap, 0, 0, SIZE, SIZE);
  const { data } = context.getImageData(0, 0, SIZE, SIZE);
  const { width: w, height: h } = bitmap;
  Object.assign(canvas, thumbSize({ w, h }));
  context.imageSmoothingQuality = "high";
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  return {
    blob,
    thumb: await toBlob(canvas, "jpeg", 0.85),
    meta: { id: newId(), name: file.name, w, h, ...metadata, ...look(data) },
  };
}

/** Decodes a photo, not larger than needed. */
export async function decode(blob: Blob, longSide = Infinity): Promise<ImageBitmap> {
  const full = await createImageBitmap(blob);
  const scale = longSide / Math.max(full.width, full.height);

  if (scale >= 1) {
    return full;
  }

  try {
    return await createImageBitmap(full, {
      resizeWidth: Math.max(1, Math.round(full.width * scale)),
      resizeHeight: Math.max(1, Math.round(full.height * scale)),
      resizeQuality: "high",
    });
  } finally {
    full.close();
  }
}
