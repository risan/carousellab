<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { designOf } from "../lib/designs";
import AddPanel from "./AddPanel.vue";
import ColorPanel from "./ColorPanel.vue";
import DesignPanel from "./DesignPanel.vue";
import FilmPanel from "./FilmPanel.vue";
import Icon from "./Icon.vue";
import LayerPanel from "./LayerPanel.vue";
import PhotosPanel from "./PhotosPanel.vue";
import PreviewDialog from "./PreviewDialog.vue";
import SaveDialog from "./SaveDialog.vue";
import Stage from "./Stage.vue";
import {
  addPhotos,
  canRedo,
  canUndo,
  closeProject,
  commit,
  copyLayer,
  darkroom,
  doc,
  importing,
  redo,
  removeLayer,
  selected,
  selectedId,
  shuffle,
  undo,
} from "./state";

const TABS = [
  { id: "design", name: "Design", panel: DesignPanel },
  { id: "photos", name: "Photos", panel: PhotosPanel },
  { id: "color", name: "Colour", panel: ColorPanel },
  { id: "film", name: "Film", panel: FilmPanel },
  { id: "add", name: "Add", panel: AddPanel },
] as const;
const tab = ref<(typeof TABS)[number]["id"]>("design");
const dialog = ref<"preview" | "save">();
const adjusting = ref(false);
const layerPanel = useTemplateRef("layerPanel");
const sheet = useTemplateRef("sheet");

function openTab(id: typeof tab.value): void {
  tab.value = id;
  selectedId.value = undefined;
}

async function editText(): Promise<void> {
  await nextTick();
  layerPanel.value?.focusText();
}

let nudging = 0;

function onKey(event: KeyboardEvent): void {
  const target = event.target as HTMLElement;

  if (
    dialog.value ||
    target.matches("input:not([type=range]):not([type=checkbox]), textarea, select")
  ) {
    return;
  }

  const layer = selected.value;
  const step = event.shiftKey ? 40 : 4;
  const moves: Record<string, [number, number]> = {
    ArrowLeft: [-step, 0],
    ArrowRight: [step, 0],
    ArrowUp: [0, -step],
    ArrowDown: [0, step],
  };
  const move = moves[event.key];

  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "z") {
    event.preventDefault();
    (event.shiftKey ? redo : undo)();
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "y") {
    event.preventDefault();
    redo();
  } else if (!layer || target.matches("input[type=range]")) {
    return;
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
    event.preventDefault();
    copyLayer();
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    removeLayer();
  } else if (event.key === "Escape") {
    selectedId.value = undefined;
  } else if (move) {
    event.preventDefault();
    layer.x += move[0];
    layer.y += move[1];
    // Many small steps are one step to undo.
    clearTimeout(nudging);
    nudging = window.setTimeout(commit, 400);
  }
}

function drop(event: DragEvent): void {
  const files = [...(event.dataTransfer?.files ?? [])];

  if (files.length > 0) {
    void addPhotos(files);
  }
}

watch([tab, selectedId], () => sheet.value?.scrollTo({ top: 0 }));
onMounted(() => window.addEventListener("keydown", onKey));
onBeforeUnmount(() => window.removeEventListener("keydown", onKey));
</script>

<template>
  <div
    class="grid h-dvh grid-rows-[auto_minmax(0,1fr)_minmax(0,44dvh)_auto] overflow-hidden bg-white md:grid-cols-[5rem_22rem_minmax(0,1fr)] md:grid-rows-[auto_minmax(0,1fr)]"
    @dragover.prevent
    @drop.prevent="drop"
  >
    <header
      class="flex h-14 items-center gap-1 border-b border-line px-2 md:col-span-3 md:h-16 md:px-4"
    >
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Back to all carousels"
        title="All carousels"
        @click="closeProject"
      >
        <Icon name="left" />
      </button>
      <p class="mr-auto hidden min-w-0 truncate font-semibold sm:block">
        {{ doc!.title || "No title" }}
        <span class="font-normal text-plum-soft">{{ designOf(doc!.design).name }}</span>
      </p>
      <p
        v-if="darkroom.progress.waiting || importing.total"
        class="hidden text-sm text-plum-soft lg:block"
        role="status"
      >
        {{
          importing.total
            ? "Reading photos…"
            : `Developing film, ${darkroom.progress.waiting} to go`
        }}
      </p>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Undo"
        title="Undo"
        :disabled="!canUndo"
        @click="undo"
      >
        <Icon name="undo" />
      </button>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Redo"
        title="Redo"
        :disabled="!canRedo"
        @click="redo"
      >
        <Icon name="redo" />
      </button>
      <button
        type="button"
        class="btn btn-soft max-sm:ml-auto max-sm:gap-1.5 max-sm:px-2.5"
        title="Another layout and other colours"
        @click="shuffle"
      >
        <Icon name="shuffle" />
        <span class="max-[25rem]:sr-only">Shuffle</span>
      </button>
      <button type="button" class="btn btn-soft px-2.5 sm:px-4" @click="dialog = 'preview'">
        <Icon name="play" />
        <span class="max-sm:sr-only">Preview</span>
      </button>
      <button type="button" class="btn btn-main" @click="dialog = 'save'">
        <Icon name="save" class="max-sm:hidden" />
        Save
      </button>
    </header>

    <Stage
      v-model:adjusting="adjusting"
      class="md:col-start-3 md:row-start-2"
      @edit-text="editText"
    />

    <section
      ref="sheet"
      class="overflow-y-auto border-line p-4 max-md:border-t md:col-start-2 md:row-start-2 md:border-r md:p-5"
      data-testid="panel"
      :aria-label="selected ? 'Settings' : TABS.find(({ id }) => id === tab)!.name"
    >
      <LayerPanel v-if="selected" ref="layerPanel" v-model:adjusting="adjusting" />
      <KeepAlive v-else>
        <component :is="TABS.find(({ id }) => id === tab)!.panel" />
      </KeepAlive>
    </section>

    <nav
      class="grid grid-cols-5 border-t border-line pb-[env(safe-area-inset-bottom)] md:col-start-1 md:row-start-2 md:flex md:flex-col md:gap-1 md:border-t-0 md:border-r md:p-2"
      aria-label="Tools"
    >
      <button
        v-for="{ id, name } in TABS"
        :key="id"
        type="button"
        class="grid justify-items-center gap-1 rounded-xl py-2 text-[0.8125rem] font-medium"
        :class="
          tab === id && !selected ? 'text-tomato md:bg-petal' : 'text-plum-soft hover:text-plum'
        "
        :aria-pressed="tab === id && !selected"
        @click="openTab(id)"
      >
        <Icon :name="id" class="size-6" />
        {{ name }}
      </button>
    </nav>

    <PreviewDialog
      v-if="dialog === 'preview'"
      @close="dialog = undefined"
      @save="dialog = 'save'"
    />
    <SaveDialog v-if="dialog === 'save'" @close="dialog = undefined" />
  </div>
</template>
