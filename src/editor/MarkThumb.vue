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
  const scale = 100 / Math.max(w, h);
  context.translate((120 - w * scale) / 2, (120 - Math.max(h * scale, 4)) / 2);
  context.scale(scale, scale);
  context.fillStyle = props.mark === "filmstrip" ? "#ffffff" : "#3a0a18";
  context.strokeStyle = "#3a0a18";
  draw(context, w, Math.max(h, 4 / scale));
});
</script>

<template>
  <canvas ref="canvas" width="120" height="120" class="size-3/4" />
</template>
