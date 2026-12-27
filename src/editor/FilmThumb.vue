<script setup lang="ts">
import { onBeforeUnmount, onMounted, useTemplateRef, watch } from "vue";
import { drawFilm } from "./film-thumbs";

const props = defineProps<{ photo: string; film: string }>();
const canvas = useTemplateRef("canvas");
let isGone = false;
let observer: IntersectionObserver | undefined;

function draw(): void {
  const { photo, film } = props;
  drawFilm(canvas.value!, photo, film, () => !isGone && props.photo === photo).catch(console.error);
}

// The full list has more than 70 films, and few people scroll through all of them.
onMounted(() => {
  observer = new IntersectionObserver((entries) => {
    if (entries.some(({ isIntersecting }) => isIntersecting)) {
      observer!.disconnect();
      draw();
    }
  });
  observer.observe(canvas.value!);
});
watch(() => props.photo, draw);
onBeforeUnmount(() => {
  isGone = true;
  observer?.disconnect();
});
</script>

<template>
  <!-- One pixel wide until it is drawn. -->
  <canvas
    ref="canvas"
    width="1"
    height="1"
    class="block aspect-square w-full rounded-[0.6rem] bg-rose/50 object-cover"
  />
</template>
