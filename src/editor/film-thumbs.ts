import type { Engine } from "@risan/filmlab";
import { thumbSize } from "../lib/photos";
import { darkroom, photos } from "./state";

type Small = Parameters<Engine["drawThumbnail"]>[1];

let engine: Engine | undefined;
/** The film list shows one photo on many films, and the engine only reads it again when this object changes. */
let known: { photo: string; small: Promise<Small> } | undefined;

async function smallOf(photo: string): Promise<Small> {
  const { thumb, meta } = photos.get(photo)!;

  return { picture: await thumb.arrayBuffer(), ...thumbSize(meta) };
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
    known = { photo, small: smallOf(photo) };
  }

  // Grain is far too coarse at this size.
  const look = { ...DEFAULTS, film, grain: 0 };
  await engine.drawThumbnail(target, await known.small, look, 1, isWanted);
}
