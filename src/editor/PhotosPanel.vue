<script setup lang="ts">
import { computed, ref } from "vue";
import { blank } from "../lib/designs";
import AddPhotos from "./AddPhotos.vue";
import Icon from "./Icon.vue";
import { addFrame, addPhotos, doc, movePhoto, photoOrder, photos, removePhoto } from "./state";
import Thumb from "./Thumb.vue";

const chosen = ref<string>();
const dragged = ref<number>();
const place = computed(() => photoOrder.value.indexOf(chosen.value ?? ""));

const isShown = (id: string) =>
  doc.value!.layers.some((layer) => layer.type === "photo" && layer.photo === id);

function drop(to: number): void {
  if (dragged.value !== undefined && dragged.value !== to) {
    movePhoto(dragged.value, to);
  }

  dragged.value = undefined;
}
</script>

<template>
  <div class="grid gap-4">
    <AddPhotos class="btn btn-soft" @files="addPhotos">
      <Icon name="add" />
      Add photos
    </AddPhotos>

    <p v-if="photoOrder.length" class="text-sm text-plum-soft">
      {{ doc!.rows ? "The grid" : "The carousel" }} follows this order. Drag a photo, or tap it for
      more.
    </p>

    <div class="grid grid-cols-3 gap-2.5">
      <button
        v-for="(id, i) in photoOrder"
        :key="id"
        type="button"
        class="choice relative aspect-square"
        :class="dragged === i && 'opacity-40'"
        :aria-pressed="chosen === id"
        :aria-label="`Photo ${i + 1}: ${photos.get(id)?.meta.name}`"
        draggable="true"
        @click="chosen = chosen === id ? undefined : id"
        @dragstart="dragged = i"
        @dragend="dragged = undefined"
        @dragover.prevent
        @drop.prevent="drop(i)"
      >
        <Thumb :photo="id" class="size-full rounded-[0.6rem]" />
        <span
          v-if="!isShown(id)"
          class="absolute inset-x-1 bottom-1 rounded-md bg-white/90 px-1 text-xs font-semibold"
          >Not used</span
        >
      </button>
    </div>

    <div v-if="place >= 0" class="flex flex-wrap gap-2">
      <button type="button" class="btn btn-soft" @click="addFrame(chosen)">
        <Icon name="add" />
        {{ doc!.rows ? "Put on the grid" : "Put on this slide" }}
      </button>
      <button
        type="button"
        class="btn btn-soft"
        :disabled="place === 0"
        @click="movePhoto(place, place - 1)"
      >
        <Icon name="left" />
        Earlier
      </button>
      <button
        type="button"
        class="btn btn-soft"
        :disabled="place === photoOrder.length - 1"
        @click="movePhoto(place, place + 1)"
      >
        Later
        <Icon name="right" />
      </button>
      <button
        type="button"
        class="btn btn-soft"
        :disabled="photoOrder.length === 1 && doc!.design !== blank.id"
        @click="removePhoto(chosen!)"
      >
        <Icon name="trash" />
        Remove
      </button>
    </div>
  </div>
</template>
