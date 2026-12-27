<script setup lang="ts">
const props = defineProps<{ label: string; value: number; min?: number }>();
const emit = defineEmits<{ change: [value: number] }>();

function change(event: Event): void {
  const input = event.target as HTMLInputElement;
  const value = input.valueAsNumber;

  if (Number.isFinite(value)) {
    emit("change", Math.min(99999, Math.max(props.min ?? -99999, value)));
  }

  // Also when nothing changed, because the field could be empty.
  input.value = String(Math.round(props.value));
}
</script>

<template>
  <label class="grid gap-1 text-[0.8125rem]">
    {{ label }}
    <input
      type="number"
      class="h-10 w-full rounded-xl border border-line px-2.5 text-base tabular-nums"
      :value="Math.round(value)"
      @change="change"
    />
  </label>
</template>
