<script setup lang="ts">
import { computed } from "vue";
import { colorOf } from "../lib/render";
import type { Paint } from "../lib/types";
import { commit, doc } from "./state";

const props = withDefaults(defineProps<{ label?: string }>(), { label: "Colour" });
const model = defineModel<Paint>({ required: true });
const PAINTS = [
  ["ink", "Text colour"],
  ["accent", "Accent"],
  ["soft", "Soft colour"],
  ["paper", "Background colour"],
  ["#ffffff", "White"],
  ["#141414", "Black"],
] as const;
const isOwn = computed(() => !PAINTS.some(([paint]) => paint === model.value));

function choose(paint: Paint): void {
  model.value = paint;
  commit();
}
</script>

<template>
  <div class="flex flex-wrap gap-2.5" role="group" :aria-label="props.label">
    <button
      v-for="[paint, name] in PAINTS"
      :key="paint"
      type="button"
      class="choice size-9 rounded-full border border-black/10"
      :aria-label="name"
      :title="name"
      :aria-pressed="model === paint"
      :style="{ background: colorOf(paint, doc!.palette) }"
      @click="choose(paint)"
    />
    <label
      class="choice relative size-9 overflow-hidden rounded-full bg-[conic-gradient(#e33,#ec3,#3b5,#3bd,#53d,#e3a,#e33)]"
      :class="isOwn && 'outline-tomato!'"
      title="Any colour"
    >
      <input
        type="color"
        class="absolute inset-0 size-full opacity-0"
        aria-label="Any colour"
        :value="colorOf(model, doc!.palette)"
        @input="model = ($event.target as HTMLInputElement).value"
        @change="commit()"
      />
    </label>
  </div>
</template>
