<script setup lang="ts">
import { onMounted, useTemplateRef } from "vue";
import Icon from "./Icon.vue";

defineProps<{ title: string }>();
const emit = defineEmits<{ close: [] }>();
const dialog = useTemplateRef("dialog");
onMounted(() => dialog.value!.showModal());
</script>

<template>
  <dialog
    ref="dialog"
    class="m-auto max-h-[94dvh] w-[min(30rem,calc(100vw-1.5rem))] overflow-y-auto rounded-3xl bg-white p-5 text-plum backdrop:bg-plum/55"
    :aria-label="title"
    @close="emit('close')"
    @click.self="emit('close')"
  >
    <div class="mb-4 flex items-center justify-between gap-3">
      <h2 class="text-xl font-bold">{{ title }}</h2>
      <button type="button" class="btn btn-bare px-2.5" aria-label="Close" @click="emit('close')">
        <Icon name="close" />
      </button>
    </div>
    <slot />
  </dialog>
</template>
