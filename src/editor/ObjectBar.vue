<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { colorOf } from "../lib/render";
import type { Layer } from "../lib/types";
import Icon from "./Icon.vue";
import PaintPicker from "./PaintPicker.vue";
import PhotoPicker from "./PhotoPicker.vue";
import { copyLayer, doc, removeLayer, reorder, selectedId, toggleLock } from "./state";

/** The quick actions next to the chosen layer. Everything else is in the panel. */
const props = defineProps<{ layer: Layer; opensUp: boolean }>();
const emit = defineEmits<{ editText: [] }>();
const adjusting = defineModel<boolean>("adjusting", { required: true });
const isOpen = ref(false);

const actions = computed(
  () =>
    [
      { name: "Make a copy", icon: "copy", run: copyLayer },
      { name: "Bring to the front", icon: "front", run: () => reorder("front") },
      { name: "Send to the back", icon: "back", run: () => reorder("back") },
      { name: "Lock", icon: "lock", run: lock },
      { name: "Delete", icon: "trash", run: () => removeLayer() },
    ] as const,
);

function lock(): void {
  toggleLock(props.layer);
  selectedId.value = undefined;
}

watch(
  () => props.layer.id,
  () => (isOpen.value = false),
);
</script>

<template>
  <div
    class="rounded-2xl bg-white p-1 text-plum shadow-[0_6px_24px_-6px_rgb(58_10_24/0.45)]"
    role="toolbar"
    aria-label="Quick actions"
    data-testid="bar"
  >
    <div v-if="adjusting" class="flex items-center gap-2 pl-3 text-sm whitespace-nowrap">
      Drag the photo
      <button type="button" class="btn btn-main" @click="adjusting = false">Done</button>
    </div>
    <button
      v-else-if="layer.locked"
      type="button"
      class="btn btn-bare text-sm"
      @click="toggleLock(layer)"
    >
      <Icon name="unlock" />
      Unlock
    </button>
    <div v-else class="flex flex-wrap">
      <button
        type="button"
        class="btn btn-bare px-2.5"
        :aria-label="layer.type === 'photo' ? 'Change the photo' : 'Change the colour'"
        :title="layer.type === 'photo' ? 'Change the photo' : 'Change the colour'"
        :aria-expanded="isOpen"
        @click="isOpen = !isOpen"
      >
        <Icon v-if="layer.type === 'photo'" name="swap" />
        <span
          v-else
          class="size-5 rounded-full border border-black/15"
          :style="{ background: colorOf(layer.color, doc!.palette) }"
        />
      </button>
      <button
        v-if="layer.type === 'photo' && layer.photo"
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Move the photo in its frame"
        title="Move the photo in its frame"
        @click="adjusting = true"
      >
        <Icon name="move" />
      </button>
      <button
        v-if="layer.type === 'text'"
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Change the words"
        title="Change the words"
        @click="emit('editText')"
      >
        <Icon name="edit" />
      </button>
      <span class="mx-0.5 my-2 w-px bg-line" />
      <button
        v-for="{ name, icon, run } in actions"
        :key="name"
        type="button"
        class="btn btn-bare px-2.5"
        :aria-label="name"
        :title="name"
        @click="run"
      >
        <Icon :name="icon" />
      </button>
    </div>
    <div
      v-if="isOpen && !adjusting && !layer.locked"
      class="absolute inset-x-0 rounded-2xl bg-white p-2.5 shadow-[0_6px_24px_-6px_rgb(58_10_24/0.45)]"
      :class="opensUp ? 'bottom-full mb-2' : 'top-full mt-2'"
    >
      <PhotoPicker v-if="layer.type === 'photo'" :layer="layer" />
      <PaintPicker v-else v-model="layer.color" />
    </div>
  </div>
</template>
