<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { WIDTH, heightOf } from "../lib/formats";
import { drawPart } from "../lib/render";
import { doc, pictures, version } from "./state";

const props = defineProps<{ slide: number; width: number }>();
const canvas = useTemplateRef("canvas");
const isNear = ref(false);
let observer: IntersectionObserver | undefined;
let frame = 0;

function draw(): void {
  frame = 0;
  const value = doc.value;
  const target = canvas.value;

  if (!value || !target || props.slide >= value.slides) {
    return;
  }

  const width = Math.round(props.width * Math.min(devicePixelRatio, 2));
  const scale = width / WIDTH;
  const height = Math.round(heightOf(value) * scale);

  if (target.width !== width || target.height !== height) {
    target.width = width;
    target.height = height;
  }

  drawPart(target.getContext("2d", { alpha: false })!, value, pictures, {
    from: props.slide,
    scale,
  });
}

// Slides that are far away give their memory back.
watch(isNear, (near) => {
  if (!near && canvas.value) {
    canvas.value.width = 0;
  }
});
watch([version, isNear, () => props.width, () => props.slide], () => {
  if (isNear.value && !frame) {
    frame = requestAnimationFrame(draw);
  }
});

onMounted(() => {
  // Slides that are far away are drawn when they come closer.
  observer = new IntersectionObserver(
    // There can be several changes at once, and only the last one is still true.
    (entries) => (isNear.value = entries.at(-1)!.isIntersecting),
    { rootMargin: "0px 60%" },
  );
  observer.observe(canvas.value!);
});
onBeforeUnmount(() => {
  observer?.disconnect();
  cancelAnimationFrame(frame);
});
</script>

<template>
  <canvas ref="canvas" class="block shrink-0" />
</template>
