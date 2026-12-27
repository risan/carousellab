<script setup lang="ts">
/** True for one picture over the profile grid, false for a carousel. */
const isGrid = defineModel<boolean>({ required: true });
const KINDS = [
  { name: "Carousel", value: false },
  { name: "Profile grid", value: true },
];
</script>

<template>
  <div class="grid grid-cols-2 gap-1 rounded-xl bg-petal p-1">
    <button
      v-for="{ name, value } in KINDS"
      :key="name"
      type="button"
      class="flex h-10 items-center justify-center gap-2 rounded-lg text-sm font-semibold"
      :class="isGrid === value && 'bg-white shadow-sm'"
      :aria-pressed="isGrid === value"
      @click="isGrid = value"
    >
      <svg viewBox="0 0 24 24" class="size-5" fill="currentColor" aria-hidden="true">
        <path
          v-if="value"
          d="M4 3h4.6v5.3H4zM9.7 3h4.6v5.3H9.7zM15.4 3H20v5.3h-4.6zM4 9.4h4.6v5.2H4zM9.7 9.4h4.6v5.2H9.7zM15.4 9.4H20v5.2h-4.6zM4 15.7h4.6V21H4zM9.7 15.7h4.6V21H9.7zM15.4 15.7H20V21h-4.6z"
        />
        <path v-else d="M1 6h6v12H1zM8.5 6h7v12h-7zM17 6h6v12h-6z" />
      </svg>
      {{ name }}
    </button>
  </div>
</template>
