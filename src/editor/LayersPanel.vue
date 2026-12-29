<script setup lang="ts">
import { computed } from "vue";
import { MARKS } from "../lib/marks";
import type { Layer } from "../lib/types";
import Icon from "./Icon.vue";
import MarkThumb from "./MarkThumb.vue";
import {
  doc,
  layersOn,
  middleSlide,
  movePast,
  photos,
  removeLayer,
  selectedId,
  toggleLock,
} from "./state";
import Thumb from "./Thumb.vue";

const layers = computed(() => layersOn(middleSlide.value));

function nameOf(layer: Layer): string {
  if (layer.type === "photo") {
    return (layer.photo && photos.get(layer.photo)?.meta.name) || "Empty frame";
  }

  return layer.type === "text"
    ? layer.text.trim() || "Empty text"
    : (MARKS[layer.mark]?.name ?? "Drawing");
}
</script>

<template>
  <div class="grid gap-4">
    <div class="grid gap-1">
      <h2 class="heading">{{ doc!.rows ? "Layers" : `Layers on slide ${middleSlide + 1}` }}</h2>
      <p class="text-sm text-plum-soft">
        {{
          layers.length
            ? "The first one is in front. A locked layer cannot move by accident."
            : "Nothing is here yet. Add photos, words or drawings."
        }}
      </p>
    </div>
    <ul class="grid gap-1.5">
      <li
        v-for="(layer, i) in layers"
        :key="layer.id"
        class="flex items-center rounded-xl bg-petal pr-1"
      >
        <button
          type="button"
          class="flex min-w-0 grow items-center gap-2.5 rounded-xl p-1.5 text-left text-sm"
          :aria-label="`Choose ${nameOf(layer)}`"
          @click="selectedId = layer.id"
        >
          <span
            class="grid size-10 shrink-0 place-items-center overflow-hidden rounded-lg bg-white"
          >
            <Thumb
              v-if="layer.type === 'photo' && layer.photo"
              :photo="layer.photo"
              class="size-full"
            />
            <Icon v-else-if="layer.type === 'photo'" name="photos" />
            <span v-else-if="layer.type === 'text'" class="text-lg font-semibold">T</span>
            <MarkThumb v-else :key="layer.mark" :mark="layer.mark" />
          </span>
          <span class="truncate">{{ nameOf(layer) }}</span>
        </button>
        <button
          type="button"
          class="btn btn-bare px-1.5"
          :aria-label="`Move ${nameOf(layer)} forward`"
          title="Forward"
          :disabled="i === 0"
          @click="movePast(layer, layers[i - 1]!)"
        >
          <Icon name="up" />
        </button>
        <button
          type="button"
          class="btn btn-bare px-1.5"
          :aria-label="`Move ${nameOf(layer)} backward`"
          title="Backward"
          :disabled="i === layers.length - 1"
          @click="movePast(layer, layers[i + 1]!)"
        >
          <Icon name="down" />
        </button>
        <button
          type="button"
          class="btn btn-bare px-1.5"
          :class="!layer.locked && 'text-plum/40'"
          :aria-label="`Lock ${nameOf(layer)}`"
          title="Lock"
          :aria-pressed="Boolean(layer.locked)"
          @click="toggleLock(layer)"
        >
          <Icon :name="layer.locked ? 'lock' : 'unlock'" />
        </button>
        <button
          type="button"
          class="btn btn-bare px-1.5"
          :aria-label="`Delete ${nameOf(layer)}`"
          title="Delete"
          @click="removeLayer(layer.id)"
        >
          <Icon name="trash" />
        </button>
      </li>
    </ul>
  </div>
</template>
