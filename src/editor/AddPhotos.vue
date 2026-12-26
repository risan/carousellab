<script setup lang="ts">
const emit = defineEmits<{ files: [files: File[]] }>();

function pick(event: Event): void {
  const input = event.target as HTMLInputElement;
  const files = [...(input.files ?? [])];
  // Without this, the same photos could not be chosen a second time.
  input.value = "";

  if (files.length > 0) {
    emit("files", files);
  }
}
</script>

<template>
  <label class="focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-plum">
    <slot />
    <input
      type="file"
      multiple
      class="sr-only"
      accept="image/*,.heic,.heif,.dng,.cr2,.cr3,.nef,.arw,.raf,.orf,.rw2"
      @change="pick"
    />
  </label>
</template>
