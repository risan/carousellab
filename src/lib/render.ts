import { drawBackdrop } from "./backdrops";
import { photoPlacement } from "./focus";
import { WIDTH, heightOf, postHeightOf } from "./formats";
import { drawFrame } from "./frames";
import { boundsOf, boxOf, type Rect } from "./geometry";
import { MARKS } from "./marks";
import { drawText } from "./text";
import type { Doc, Layer, Paint, Palette, PhotoAdjust, PhotoLayer, Role } from "./types";

export type Context = CanvasRenderingContext2D | OffscreenCanvasRenderingContext2D;
export type Picture = CanvasImageSource & { width: number; height: number };

export interface Pictures {
  /** Nothing while the picture is still loading. */
  get: (photo: string, film: string) => Picture | undefined;
  /** The small version for a blurred backdrop. It is the same for all slides, or their colours would not meet. */
  small: (photo: string, film: string) => Picture | undefined;
}

export const filmOf = (doc: Doc, layer: PhotoLayer): string => layer.film ?? doc.film.id;

export const colorOf = (paint: Paint, palette: Palette): string => palette[paint as Role] ?? paint;

const hasAdjust = (adjust?: PhotoAdjust): adjust is PhotoAdjust =>
  Boolean(adjust && (adjust.exposure || adjust.contrast || adjust.warmth));

/**
 * Filter-independent exposure, contrast and warmth on an isolated buffer so preview and export match across all
 * browsers (including Safari without canvas filter support) while preserving transparent pixels untouched.
 */
function adjustPixels(data: Uint8ClampedArray, adjust: PhotoAdjust): void {
  const exp = 1 + (adjust.exposure ?? 0) / 100;
  const con = 1 + (adjust.contrast ?? 0) / 100;
  const warm = (adjust.warmth ?? 0) / 50;
  const lutR = new Uint8ClampedArray(256);
  const lutG = new Uint8ClampedArray(256);
  const lutB = new Uint8ClampedArray(256);

  for (let v = 0; v < 256; v++) {
    const base = (v * exp - 128) * con + 128;
    lutR[v] = base + warm * 24;
    lutG[v] = base + warm * 5;
    lutB[v] = base - warm * 24;
  }

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) {
      continue;
    }

    data[i] = lutR[data[i]!]!;
    data[i + 1] = lutG[data[i + 1]!]!;
    data[i + 2] = lutB[data[i + 2]!]!;
  }
}

function drawIsolated(
  context: Context,
  picture: Picture,
  source: Rect,
  dest: Rect,
  layer: PhotoLayer,
  scale: number,
): void {
  // Intersect dest with the current output canvas bounds so large multi-tile grids keep full resolution per tile.
  let subDest = dest;
  let subSource = source;

  if (Math.abs(layer.rot) < 0.01 && context.canvas.width > 0 && context.canvas.height > 0) {
    const inv = context.getTransform().inverse();
    const tl = inv.transformPoint(new DOMPoint(0, 0));
    const br = inv.transformPoint(new DOMPoint(context.canvas.width, context.canvas.height));
    const visLeft = Math.max(dest.x, Math.min(tl.x, br.x) - 2 / scale);
    const visTop = Math.max(dest.y, Math.min(tl.y, br.y) - 2 / scale);
    const visRight = Math.min(dest.x + dest.w, Math.max(tl.x, br.x) + 2 / scale);
    const visBottom = Math.min(dest.y + dest.h, Math.max(tl.y, br.y) + 2 / scale);

    if (visRight <= visLeft || visBottom <= visTop) {
      return;
    }

    const u0 = (visLeft - dest.x) / dest.w;
    const u1 = (visRight - dest.x) / dest.w;
    const v0 = (visTop - dest.y) / dest.h;
    const v1 = (visBottom - dest.y) / dest.h;
    const su0 = layer.flipX ? 1 - u1 : u0;
    const su1 = layer.flipX ? 1 - u0 : u1;
    const sv0 = layer.flipY ? 1 - v1 : v0;
    const sv1 = layer.flipY ? 1 - v0 : v1;
    subDest = { x: visLeft, y: visTop, w: visRight - visLeft, h: visBottom - visTop };
    subSource = {
      x: source.x + su0 * source.w,
      y: source.y + sv0 * source.h,
      w: (su1 - su0) * source.w,
      h: (sv1 - sv0) * source.h,
    };
  }

  const pw = Math.max(1, Math.min(4096, Math.round(subDest.w * scale)));
  const ph = Math.max(1, Math.min(4096, Math.round(subDest.h * scale)));
  const buffer = document.createElement("canvas");
  buffer.width = pw;
  buffer.height = ph;
  const bctx = buffer.getContext("2d", { willReadFrequently: true })!;
  bctx.imageSmoothingEnabled = true;
  bctx.imageSmoothingQuality = "high";

  if (layer.flipX || layer.flipY) {
    bctx.translate(pw / 2, ph / 2);
    bctx.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
    bctx.drawImage(
      picture,
      subSource.x,
      subSource.y,
      subSource.w,
      subSource.h,
      -pw / 2,
      -ph / 2,
      pw,
      ph,
    );
  } else {
    bctx.drawImage(picture, subSource.x, subSource.y, subSource.w, subSource.h, 0, 0, pw, ph);
  }

  const image = bctx.getImageData(0, 0, pw, ph);
  adjustPixels(image.data, layer.adjust!);
  bctx.putImageData(image, 0, 0);

  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  context.drawImage(buffer, 0, 0, pw, ph, subDest.x, subDest.y, subDest.w, subDest.h);
  // Release backing store immediately on Safari.
  buffer.width = 0;
}

function drawPhoto(
  context: Context,
  layer: PhotoLayer,
  doc: Doc,
  pictures: Pictures,
  scale: number,
): void {
  drawFrame(context, {
    frame: layer.frame,
    w: layer.w,
    h: layer.h,
    shadow: layer.shadow,
    scale,
    palette: doc.palette,
    drawInside: (inner) => {
      const picture = layer.photo ? pictures.get(layer.photo, filmOf(doc, layer)) : undefined;

      if (!picture) {
        context.fillStyle = doc.palette.soft;
        context.fillRect(inner.x, inner.y, inner.w, inner.h);

        return;
      }

      if (layer.fit === "contain") {
        context.fillStyle = doc.palette.paper;
        context.fillRect(inner.x, inner.y, inner.w, inner.h);
      }

      const { source, dest } = photoPlacement(picture, inner, layer);

      if (hasAdjust(layer.adjust)) {
        drawIsolated(context, picture, source, dest, layer, scale);
      } else {
        context.save();
        context.imageSmoothingEnabled = true;
        context.imageSmoothingQuality = "high";

        if (layer.flipX || layer.flipY) {
          context.translate(dest.x + dest.w / 2, dest.y + dest.h / 2);
          context.scale(layer.flipX ? -1 : 1, layer.flipY ? -1 : 1);
          context.drawImage(
            picture,
            source.x,
            source.y,
            source.w,
            source.h,
            -dest.w / 2,
            -dest.h / 2,
            dest.w,
            dest.h,
          );
        } else {
          context.drawImage(
            picture,
            source.x,
            source.y,
            source.w,
            source.h,
            dest.x,
            dest.y,
            dest.w,
            dest.h,
          );
        }

        context.restore();
      }

      if (layer.scrim) {
        const top = layer.scrim === "top";
        const shade = context.createLinearGradient(
          0,
          top ? inner.y : inner.y + inner.h,
          0,
          inner.y + inner.h * 0.5,
        );
        shade.addColorStop(0, "rgb(0 0 0 / 0.5)");
        shade.addColorStop(0.5, "rgb(0 0 0 / 0.18)");
        shade.addColorStop(1, "rgb(0 0 0 / 0)");
        context.fillStyle = shade;
        context.fillRect(inner.x, inner.y, inner.w, inner.h);
      }
    },
  });
}

function drawLayer(
  context: Context,
  layer: Layer,
  doc: Doc,
  pictures: Pictures,
  scale: number,
): void {
  const { opacity = 1 } = layer;

  if (opacity < 1) {
    // Drawn as a whole first. Otherwise the paper of a frame would show through its photo.
    const sheet = document.createElement("canvas");
    sheet.width = context.canvas.width;
    sheet.height = context.canvas.height;
    const whole = sheet.getContext("2d")!;
    whole.setTransform(context.getTransform());
    drawLayer(whole, { ...layer, opacity: 1 }, doc, pictures, scale);
    context.save();
    context.resetTransform();
    context.globalAlpha = opacity;
    context.drawImage(sheet, 0, 0);
    context.restore();
    // Safari keeps the memory of a canvas for a long time.
    sheet.width = 0;

    return;
  }

  const { x, y, w, h } = boxOf(layer);
  context.save();
  context.translate(x + w / 2, y + h / 2);
  context.rotate((layer.rot * Math.PI) / 180);
  context.translate(-w / 2, -h / 2);

  if (layer.type === "photo") {
    drawPhoto(context, layer, doc, pictures, scale);
  } else if (layer.type === "text") {
    drawText(
      context,
      layer,
      colorOf(layer.color, doc.palette),
      layer.bg ? colorOf(layer.bg, doc.palette) : undefined,
      scale,
    );
  } else {
    const color = colorOf(layer.color, doc.palette);
    context.fillStyle = color;
    context.strokeStyle = color;
    MARKS[layer.mark]?.draw(context, w, h);
  }

  context.restore();
}

interface View {
  /** The first slide. */
  from: number;
  count?: number;
  /** Only this row of a grid. */
  row?: number;
  scale: number;
}

/** Draws a part of the carousel: one slide, or several next to each other. */
export function drawPart(context: Context, doc: Doc, pictures: Pictures, view: View): void {
  const steps = drawSteps(context, doc, pictures, view);

  while (!steps.next().done) {
    // Everything is drawn at once.
  }
}

/** The same, but stops before each photo, so that its picture can be made just in time. */
export function* drawSteps(
  context: Context,
  doc: Doc,
  pictures: Pictures,
  { from, count = 1, row, scale }: View,
): Generator<PhotoLayer> {
  const left = from * WIDTH;
  const right = left + count * WIDTH;
  const height = heightOf(doc);
  const top = (row ?? 0) * postHeightOf(doc);
  const bottom = row === undefined ? height : top + postHeightOf(doc);
  const first = doc.photos[0];

  context.save();
  context.scale(scale, scale);
  context.translate(-left, -top);
  context.beginPath();
  context.rect(left, top, right - left, bottom - top);
  context.clip();
  drawBackdrop(context, {
    kind: doc.backdrop,
    palette: doc.palette,
    seed: doc.seed,
    width: doc.slides * WIDTH,
    height,
    from: left,
    to: right,
    photo: first && doc.backdrop === "blur" ? pictures.small(first, doc.film.id) : undefined,
  });

  for (const layer of doc.layers) {
    const { x, y, w, h } = boundsOf(layer);
    // Shadows and rough lines reach a little further than the box, and one large letter can be wider than it.
    const extra = 40 + Math.min(w, h) * 0.12 + (layer.type === "text" ? layer.size : 0);

    if (x + w + extra > left && x - extra < right && y + h + extra > top && y - extra < bottom) {
      if (layer.type === "photo") {
        yield layer;
      }

      drawLayer(context, layer, doc, pictures, scale);
    }
  }

  context.restore();
}
