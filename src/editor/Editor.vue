<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef, watch } from "vue";
import { blank, designOf } from "../lib/designs";
import AddPanel from "./AddPanel.vue";
import ColorPanel from "./ColorPanel.vue";
import DesignPanel from "./DesignPanel.vue";
import FilmPanel from "./FilmPanel.vue";
import Icon from "./Icon.vue";
import LayerPanel from "./LayerPanel.vue";
import LayersPanel from "./LayersPanel.vue";
import PhotosPanel from "./PhotosPanel.vue";
import PreviewDialog from "./PreviewDialog.vue";
import SaveDialog from "./SaveDialog.vue";
import Stage from "./Stage.vue";
import {
  addPhotos,
  canRedo,
  canUndo,
  closeProject,
  changeBit,
  copyLayer,
  darkroom,
  doc,
  endGesture,
  importing,
  leaveProject,
  problem,
  redo,
  removeLayer,
  saveNow,
  say,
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
  { id: "layers", name: "Layers", panel: LayersPanel },
] as const;
// Someone who starts from scratch has nothing to choose a design for.
const tab = ref<(typeof TABS)[number]["id"]>(doc.value!.design === blank.id ? "add" : "design");
const dialog = ref<"preview" | "save">();
const adjusting = ref(false);
const layerPanel = useTemplateRef("layerPanel");
const sheet = useTemplateRef("sheet");
const stage = useTemplateRef("stage");

function openTab(id: typeof tab.value): void {
  tab.value = id;
  selectedId.value = undefined;
}

async function editText(): Promise<void> {
  await nextTick();
  layerPanel.value?.focusText();
}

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
  } else if (target.matches("input[type=range]")) {
    return;
  } else if (!layer) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      stage.value?.step(event.key === "ArrowLeft" ? -1 : 1);
    }
  } else if (event.key === "Escape") {
    selectedId.value = undefined;
  } else if (layer.locked) {
    return;
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "d") {
    event.preventDefault();
    copyLayer();
  } else if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    removeLayer();
  } else if (move) {
    event.preventDefault();
    changeBit("move", () => {
      layer.x += move[0];
      layer.y += move[1];
    });
  }
}

function drop(event: DragEvent): void {
  const files = [...(event.dataTransfer?.files ?? [])];

  if (files.length > 0 && !dialog.value) {
    void addPhotos(files);
  }
}

watch(
  () => darkroom.progress.failed,
  (failed) => failed && say("This browser could not develop the film. You see the plain photos."),
);
watch([tab, selectedId], () => sheet.value?.scrollTo({ top: 0 }));

/** Whatever people press next is another step than the small changes before it. */
const onPress = (event: Event) => {
  if (!(event instanceof KeyboardEvent && event.key.startsWith("Arrow"))) {
    endGesture();
  }
};
onMounted(() => {
  window.addEventListener("keydown", onPress, { capture: true });
  window.addEventListener("pointerdown", onPress, { capture: true });
  window.addEventListener("keydown", onKey);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onPress, { capture: true });
  window.removeEventListener("pointerdown", onPress, { capture: true });
  window.removeEventListener("keydown", onKey);
});
</script>

<template>
  <div
    class="grid h-dvh grid-rows-[auto_minmax(0,1fr)_minmax(0,var(--sheet))_auto] overflow-hidden bg-white side:grid-cols-[5rem_minmax(14rem,22rem)_minmax(0,2fr)] side:grid-rows-[auto_minmax(0,1fr)]"
    :style="{ '--sheet': doc!.rows ? '36dvh' : '44dvh' }"
    @dragover.prevent
    @drop.prevent="drop"
  >
    <header class="border-b border-line side:col-span-3">
      <div class="flex h-14 items-center gap-1 px-2 side:h-16 side:px-4 short:h-13">
        <button
          type="button"
          class="btn btn-bare px-2.5"
          aria-label="Back to all projects"
          title="All projects"
          @click="closeProject()"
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
      </div>
      <div
        v-if="problem"
        class="flex flex-wrap items-center gap-2 bg-plum px-4 py-2 text-sm text-white"
        role="alert"
      >
        <p class="mr-auto">{{ problem }}</p>
        <button type="button" class="btn bg-white/15" @click="saveNow()">Try again</button>
        <button type="button" class="btn bg-white/15" @click="leaveProject">
          Close without saving
        </button>
      </div>
    </header>

    <Stage
      ref="stage"
      v-model:adjusting="adjusting"
      class="side:col-start-3 side:row-start-2"
      @edit-text="editText"
    />

    <section
      ref="sheet"
      class="overflow-y-auto border-line p-4 not-side:border-t side:col-start-2 side:row-start-2 side:border-r side:p-5"
      data-testid="panel"
      :aria-label="selected ? 'Settings' : TABS.find(({ id }) => id === tab)!.name"
    >
      <LayerPanel v-if="selected" ref="layerPanel" v-model:adjusting="adjusting" />
      <KeepAlive v-else>
        <component :is="TABS.find(({ id }) => id === tab)!.panel" />
      </KeepAlive>
    </section>

    <nav
      class="grid grid-cols-6 border-t border-line pb-[env(safe-area-inset-bottom)] side:col-start-1 side:row-start-2 side:flex side:flex-col side:gap-1 side:overflow-y-auto side:border-t-0 side:border-r side:p-2 short:gap-0 short:p-1"
      aria-label="Tools"
    >
      <button
        v-for="{ id, name } in TABS"
        :key="id"
        type="button"
        class="grid justify-items-center gap-1 rounded-xl py-2 text-[0.8125rem] font-medium short:gap-0 short:py-1 short:text-xs short:leading-none"
        :class="
          tab === id && !selected ? 'text-tomato side:bg-petal' : 'text-plum-soft hover:text-plum'
        "
        :aria-pressed="tab === id && !selected"
        @click="openTab(id)"
      >
        <Icon :name="id" class="size-6 short:size-5" />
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
