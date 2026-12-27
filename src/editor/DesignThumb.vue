<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from "vue";
import { plan, planGrid, whenOf } from "../lib/designs";
import type { Design, GridDesign } from "../lib/designs/kit";
import { COLUMNS, WIDTH, heightOf } from "../lib/formats";
import { loadFonts } from "../lib/fonts";
import { MONO, PALETTES } from "../lib/palettes";
import { drawPart } from "../lib/render";
import { forgetLayouts } from "../lib/text";
import type { Doc } from "../lib/types";
import { darkroom, doc, photos, version } from "./state";

/** Shows a design with the photos of this project, so people choose from their own pictures. */
const props = defineProps<{ design: Design | GridDesign }>();
const canvas = useTemplateRef("canvas");
const plain = { strength: 100, grain: 0 };
let known = "";
let shown: Doc | undefined;

/** A carousel shows only its first slides here, but a grid shows everything. */
const shownPhotos = (value: Doc) => (value.rows ? value.photos : value.photos.slice(0, 7));

function layOut(value: Doc): Doc {
  const some = shownPhotos(value).flatMap((id) => photos.get(id)?.meta ?? []);
  const { design } = props;
  const title = value.ownTitle ? value.title : design.titles[value.seed % design.titles.length]!;
  const words = { title, when: whenOf(some) };
  const { format, seed, rows = 1 } = value;
  const result =
    "draw" in design
      ? planGrid({ design, photos: some, words, rows, seed })
      : plan({ design, photos: some, words, format, seed });
  const texts = result.layers.filter((layer) => layer.type === "text");
  void loadFonts(texts).then(() => {
    forgetLayouts();
    draw();
  });

  return {
    ...value,
    ...result,
    palette: PALETTES[design.palette].colors,
    backdrop: design.backdrop,
    film: { id: "", ...plain },
  };
}

function draw(): void {
  const target = canvas.value;

  if (!target || !shown) {
    return;
  }

  const most = shown.rows ? COLUMNS : 2;
  const count = Math.min(most, shown.slides);
  const scale = 0.5 / most;
  target.width = WIDTH * scale * most;
  target.height = heightOf(shown) * scale;
  const context = target.getContext("2d")!;
  context.fillStyle = shown.palette.paper;
  context.fillRect(0, 0, target.width, target.height);
  const get = (photo: string) => darkroom.get(photo, "", plain);
  drawPart(context, shown, { get, small: get }, { from: 0, count, scale });

  // These designs come with a black and white film, and developing it only for this small picture would take long.
  if (MONO.includes(props.design.palette) && !doc.value?.ownFilm) {
    context.globalCompositeOperation = "saturation";
    context.fillStyle = "#808080";
    context.fillRect(0, 0, target.width, target.height);
  }
}

function update(): void {
  const value = doc.value;

  if (!value) {
    return;
  }

  const key = JSON.stringify([
    shownPhotos(value),
    value.format,
    value.rows,
    value.seed,
    value.ownTitle && value.title,
  ]);

  if (key !== known) {
    known = key;
    shown = layOut(value);
  }

  draw();
}

let timer = 0;
onMounted(update);
// Every change of the carousel raises the version, but these small pictures can wait.
watch(version, () => {
  clearTimeout(timer);
  timer = window.setTimeout(update, 250);
});
</script>

<template>
  <canvas ref="canvas" class="block w-full rounded-[0.6rem]" />
</template>
