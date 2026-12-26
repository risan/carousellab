<script setup lang="ts">
import { commit } from "./state";

defineProps<{ label: string; min: number; max: number; step?: number; shown?: string }>();
const model = defineModel<number>({ required: true });
</script>

<template>
  <label class="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
    <span>{{ label }}</span>
    <span class="text-plum-soft tabular-nums">{{ shown ?? Math.round(model) }}</span>
    <input
      v-model.number="model"
      type="range"
      class="col-span-2 h-8 w-full"
      :min="min"
      :max="max"
      :step="step ?? 1"
      @change="commit()"
    />
  </label>
</template>
