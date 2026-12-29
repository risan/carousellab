<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import { MARKS } from "../lib/marks";
import type { MarkKind } from "../lib/types";

const props = defineProps<{ mark: MarkKind }>();
const canvas = useTemplateRef("canvas");

/** Paper and tape marks render in warm archival tones in the picker so their details read clearly. */
const PAPER_TONES: Partial<Record<MarkKind, string>> = {
  tape: "#d4b795",
  scrap: "#ebe0cf",
  note: "#f2e5b8",
  tag: "#decbb2",
  ticket: "#e3b89b",
  stampFrame: "#e6d8c3",
  polaroid: "#ebe3d5",
};

onMounted(() => {
  const entry = MARKS[props.mark];

  if (!entry) {
    return;
  }

  const context = canvas.value!.getContext("2d")!;
  const { draw, size } = entry;
  // A long strip shows only its start.
  const [w, h] = props.mark === "filmstrip" ? [440, 440] : size;
  const scale = 192 / Math.max(w, h);
  context.translate((240 - w * scale) / 2, (240 - Math.max(h * scale, 6)) / 2);
  context.scale(scale, scale);
  context.fillStyle =
    props.mark === "filmstrip" ? "#ffffff" : (PAPER_TONES[props.mark] ?? "#3a0a18");
  context.strokeStyle = "#3a0a18";
  draw(context, w, Math.max(h, 6 / scale));
});
</script>

<template>
  <canvas ref="canvas" width="240" height="240" class="size-[78%]" />
</template>
