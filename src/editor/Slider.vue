<script setup lang="ts">
import { computed } from "vue";
import { commit } from "./state";

const props = defineProps<{
  label: string;
  min: number;
  max: number;
  step?: number;
  shown?: string;
}>();
const model = defineModel<number>({ required: true });

const isBipolar = computed(() => props.min < 0 && props.max > 0);
const range = computed(() => props.max - props.min || 1);
const pct = computed(() => ((model.value - props.min) / range.value) * 100);
const zeroPct = computed(() => ((0 - props.min) / range.value) * 100);
</script>

<template>
  <label class="grid grid-cols-[1fr_auto] items-center gap-x-3 text-sm">
    <span>{{ label }}</span>
    <span class="text-plum-soft tabular-nums">{{ shown ?? Math.round(model) }}</span>
    <span v-if="isBipolar" class="relative col-span-2 flex h-8 items-center">
      <span class="pointer-events-none relative h-1.5 w-full rounded-full bg-line">
        <span
          class="absolute top-1/2 h-3 w-0.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-plum/30"
          :style="{ left: `${zeroPct}%` }"
        />
        <span
          class="absolute inset-y-0 rounded-full bg-plum"
          :style="{
            left: `${Math.min(zeroPct, pct)}%`,
            width: `${Math.abs(pct - zeroPct)}%`,
          }"
        />
      </span>
      <input
        v-model.number="model"
        type="range"
        class="bipolar-input absolute inset-0 size-full"
        :min="min"
        :max="max"
        :step="step ?? 1"
        @change="commit()"
      />
    </span>
    <input
      v-else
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

<style scoped>
.bipolar-input {
  appearance: none;
  background: transparent;
}

.bipolar-input::-webkit-slider-thumb {
  appearance: none;
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  background: var(--color-plum);
  border: 2px solid white;
  box-shadow: 0 1px 4px rgb(58 10 24 / 0.35);
}

.bipolar-input::-moz-range-thumb {
  width: 1rem;
  height: 1rem;
  border-radius: 9999px;
  background: var(--color-plum);
  border: 2px solid white;
  box-shadow: 0 1px 4px rgb(58 10 24 / 0.35);
}
</style>
