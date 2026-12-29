<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import { drawFrame } from "../lib/frames";
import type { FrameKind } from "../lib/types";
import { doc } from "./state";

const props = defineProps<{ frame: FrameKind }>();
const canvas = useTemplateRef("canvas");

onMounted(() => {
  const context = canvas.value!.getContext("2d")!;
  context.scale(2, 2);
  context.fillStyle = "#e9dbdf";
  context.fillRect(0, 0, 120, 132);
  const [w, h] = props.frame === "film" ? [100, 76] : [84, props.frame === "instant" ? 101 : 100];
  context.translate((120 - w) / 2, (132 - h) / 2);
  drawFrame(context, {
    frame: props.frame,
    w,
    h,
    shadow: ["print", "instant", "stamp", "torn", "mat"].includes(props.frame),
    scale: 2,
    palette: { ...doc.value!.palette, ink: "#3a0a18", paper: "#ffffff" },
    drawInside: (inner) => {
      const sky = context.createLinearGradient(0, inner.y, 0, inner.y + inner.h);
      sky.addColorStop(0, "#f58f7c");
      sky.addColorStop(0.62, "#fbd3a8");
      sky.addColorStop(0.62, "#7b4c59");
      sky.addColorStop(1, "#3a0a18");
      context.fillStyle = sky;
      context.fillRect(inner.x, inner.y, inner.w, inner.h);
    },
  });
});
</script>

<template>
  <canvas ref="canvas" width="240" height="264" class="block w-full rounded-[0.6rem]" />
</template>
