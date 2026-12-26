<script setup lang="ts">
import { computed, onBeforeUnmount, watch } from "vue";
import { photos } from "./state";

const props = defineProps<{ photo: string }>();
const url = computed(() => {
  const thumb = photos.get(props.photo)?.thumb;

  return thumb && URL.createObjectURL(thumb);
});
const forget = (old?: string) => old && URL.revokeObjectURL(old);

watch(url, (_, before) => forget(before));
onBeforeUnmount(() => forget(url.value));
</script>

<template>
  <span class="block overflow-hidden bg-rose/50">
    <img v-if="url" :src="url" alt="" class="size-full object-cover" draggable="false" />
  </span>
</template>
