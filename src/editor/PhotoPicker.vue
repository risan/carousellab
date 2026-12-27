<script setup lang="ts">
import type { PhotoLayer } from "../lib/types";
import AddPhotos from "./AddPhotos.vue";
import Icon from "./Icon.vue";
import { addPhotos, doc, usePhoto } from "./state";
import Thumb from "./Thumb.vue";

defineProps<{ layer: PhotoLayer }>();
</script>

<template>
  <div class="flex gap-2.5 overflow-x-auto p-1">
    <button
      v-for="id in doc!.photos"
      :key="id"
      type="button"
      class="choice size-16 shrink-0"
      :aria-pressed="layer.photo === id"
      aria-label="Use this photo"
      @click="usePhoto(layer, id)"
    >
      <Thumb :photo="id" class="size-full rounded-[0.6rem]" />
    </button>
    <AddPhotos
      v-if="!doc!.photos.length"
      class="btn btn-soft h-16 grow"
      @files="addPhotos($event, layer.id)"
    >
      <Icon name="add" />
      Add photos
    </AddPhotos>
  </div>
</template>
