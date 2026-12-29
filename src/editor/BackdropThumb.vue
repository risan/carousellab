<script setup lang="ts">
import { onMounted, useTemplateRef, watch } from "vue";
import { drawBackdrop } from "../lib/backdrops";
import type { BackdropKind } from "../lib/types";
import { doc, pictures, version } from "./state";

const props = defineProps<{ kind: BackdropKind }>();
const LARGE: BackdropKind[] = [
  "torn",
  "crumple",
  "wash",
  "columns",
  "flow",
  "contours",
  "halftone",
  "terrazzo",
  "glow",
  "arches",
  "blocks",
  "circles",
  "split",
  "blur",
];
const canvas = useTemplateRef("canvas");

function draw(): void {
  const value = doc.value;

  if (!value || !canvas.value) {
    return;
  }

  const context = canvas.value.getContext("2d")!;
  // Fine lines and dots would not be seen in a picture of the whole slide.
  const zoom = LARGE.includes(props.kind) ? 1 : 2.4;
  const [width, height, scale] = [1620 / zoom, 1080 / zoom, 0.2 * zoom];
  context.setTransform(scale, 0, 0, scale, 0, 0);
  const first = value.photos[0];
  drawBackdrop(context, {
    kind: props.kind,
    palette: value.palette,
    seed: value.seed,
    width,
    height,
    from: 0,
    to: width,
    photo: first && props.kind === "blur" ? pictures.small(first, value.film.id) : undefined,
  });
}

onMounted(draw);
watch(version, draw);
</script>

<template>
  <canvas
    ref="canvas"
    width="324"
    height="216"
    class="block w-full rounded-[0.6rem] border border-black/8"
  />
</template>
