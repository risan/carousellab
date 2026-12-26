<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from "vue";
import { decode } from "../lib/photos";
import { toBlob } from "../lib/export";
import { photos } from "./state";

/** A small picture of a photo. The full photo in an image tag would take far more memory. */
const props = defineProps<{ photo: string }>();
const url = ref<string>();
let stopped = false;

async function load(id: string): Promise<void> {
  const blob = photos.get(id)?.blob;

  if (!blob) {
    return;
  }

  try {
    const bitmap = await decode(blob, 260);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")!.drawImage(bitmap, 0, 0);
    bitmap.close();
    const small = await toBlob(canvas, "jpeg", 0.8);

    if (!stopped && props.photo === id) {
      forget();
      url.value = URL.createObjectURL(small);
    }
  } catch (error) {
    console.error(error);
  }
}

function forget(): void {
  if (url.value) {
    URL.revokeObjectURL(url.value);
  }
}

watch(() => props.photo, load, { immediate: true });
onBeforeUnmount(() => {
  stopped = true;
  forget();
});
</script>

<template>
  <span class="block overflow-hidden bg-rose/50">
    <img v-if="url" :src="url" alt="" class="size-full object-cover" draggable="false" />
  </span>
</template>
