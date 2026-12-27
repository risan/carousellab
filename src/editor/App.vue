<script setup lang="ts">
import { onBeforeUnmount, onMounted } from "vue";
import { gridOf } from "../lib/designs";
import Editor from "./Editor.vue";
import Start from "./Start.vue";
import { doc, isUnsaved, refreshProjects, saveNow, toast, undo } from "./state";

/** Links on the home page name a design to start with, or ask for a grid. */
const query = new URLSearchParams(location.search);
const design = query.get("design") ?? undefined;
const isGrid = query.has("grid") || Boolean(gridOf(design ?? ""));

const onHide = () => {
  if (document.visibilityState === "hidden") {
    void saveNow();
  }
};
const onUnload = (event: BeforeUnloadEvent) => {
  if (isUnsaved()) {
    void saveNow();
    event.preventDefault();
  }
};
onMounted(() => {
  void refreshProjects();
  window.addEventListener("beforeunload", onUnload);
  document.addEventListener("visibilitychange", onHide);
});
onBeforeUnmount(() => {
  window.removeEventListener("beforeunload", onUnload);
  document.removeEventListener("visibilitychange", onHide);
});
</script>

<template>
  <Editor v-if="doc" />
  <Start v-else :design="design" :is-grid="isGrid" />
  <div
    v-if="toast"
    class="fixed bottom-24 left-1/2 z-50 flex w-max max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3 rounded-2xl bg-plum px-4 py-3 text-sm text-white shadow-lg md:bottom-8"
    role="status"
  >
    {{ toast.text }}
    <button v-if="toast.undo" type="button" class="font-semibold underline" @click="undo">
      Undo
    </button>
  </div>
</template>
