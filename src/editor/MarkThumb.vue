<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import { MARKS } from "../lib/marks";
import type { MarkKind } from "../lib/types";

const props = defineProps<{ mark: MarkKind }>();
const canvas = useTemplateRef("canvas");

onMounted(() => {
  const context = canvas.value!.getContext("2d")!;
  const { draw, size } = MARKS[props.mark];
  // A long strip shows only its start.
  const [w, h] = props.mark === "filmstrip" ? [440, 440] : size;
  const scale = 200 / Math.max(w, h);
  context.translate((240 - w * scale) / 2, (240 - Math.max(h * scale, 6)) / 2);
  context.scale(scale, scale);
  context.fillStyle = props.mark === "filmstrip" ? "#ffffff" : "#3a0a18";
  context.strokeStyle = "#3a0a18";
  draw(context, w, Math.max(h, 6 / scale));
});
</script>

<template>
  <canvas ref="canvas" width="240" height="240" class="size-[76%]" />
</template>
