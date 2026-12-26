import type { Engine } from "@risan/filmlab";
import { decode } from "../lib/photos";
import { toBlob } from "../lib/export";
import { darkroom, photos } from "./state";

type Small = Parameters<Engine["drawThumbnail"]>[1];

const SIDE = 240;
let engine: Engine | undefined;
/** The film list shows one photo on many films, so it is only made small once. */
let known: { photo: string; small: Promise<Small> } | undefined;

async function shrink(photo: string): Promise<Small> {
  const bitmap = await decode(photos.get(photo)!.blob, SIDE);
  const canvas = document.createElement("canvas");
  canvas.width = bitmap.width;
  canvas.height = bitmap.height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
  bitmap.close();
  const picture = await (await toBlob(canvas, "jpeg")).arrayBuffer();

  return { picture, width: canvas.width, height: canvas.height };
}

/** Draws a photo on a film. This is much faster than developing it, but only good enough for small pictures. */
export async function drawFilm(
  target: HTMLCanvasElement,
  photo: string,
  film: string,
  isWanted: () => boolean,
): Promise<void> {
  if (darkroom.progress.failed) {
    return;
  }

  const { DEFAULTS, Engine } = await import("@risan/filmlab");
  engine ??= new Engine(document.createElement("canvas"));

  if (known?.photo !== photo) {
    known = { photo, small: shrink(photo) };
  }

  // Grain is far too coarse at this size.
  const look = { ...DEFAULTS, film, grain: 0 };
  await engine.drawThumbnail(target, await known.small, look, 1, isWanted);
}
