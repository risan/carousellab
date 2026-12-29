<script setup lang="ts">
import { computed, nextTick, ref, useTemplateRef, watch } from "vue";
import { designOf, whenOf } from "../lib/designs";
import { cssFont } from "../lib/fonts";
import { COLUMNS, WIDTH, heightOf } from "../lib/formats";
import {
  GRID_LAYOUTS,
  LAYOUTS,
  customLayout,
  gridCells,
  mergeCells,
  splitCell,
  type GridCell,
} from "../lib/layouts";
import { DRAWINGS, MARKS } from "../lib/marks";
import { formatExif } from "../lib/photos";
import Icon from "./Icon.vue";
import MarkThumb from "./MarkThumb.vue";
import Slider from "./Slider.vue";
import { addFrame, addMark, addText, doc, photos, useLayout } from "./state";

const fonts = computed(() => designOf(doc.value!.design).fonts);
const when = computed(() => whenOf(doc.value!.photos.flatMap((id) => photos.get(id)?.meta ?? [])));
const firstExif = computed(() => {
  for (const id of doc.value!.photos) {
    const stamp = formatExif(photos.get(id)?.meta.exif);

    if (stamp) {
      return stamp;
    }
  }

  return "";
});
const presets = computed(() => (doc.value!.rows ? GRID_LAYOUTS : LAYOUTS));
const areaRatio = computed(
  () => (doc.value!.rows ? COLUMNS * WIDTH : WIDTH) / heightOf(doc.value!),
);

const texts = computed(() => [
  { name: "A big line", text: "Your words", font: fonts.value[0], size: 130, leading: 1 },
  { name: "A caption", text: "Caption", font: fonts.value[1], size: 44 },
  { name: "The date", text: when.value, font: fonts.value[1], size: 44 },
  { name: "Handwriting", text: "note to self", font: "caveat", size: 96, rot: -4 },
  { name: "Elegant", text: "et cetera", font: "bodoni-italic", size: 150, leading: 1 },
  { name: "Loud", text: "LOUD", font: "anton", size: 190, leading: 1 },
  {
    name: "Kicker",
    text: "ISSUE 01",
    font: "hanken",
    size: 34,
    caps: true,
    tracking: 0.16,
  },
  {
    name: "Typewriter",
    text: "35mm · 01",
    font: "mono",
    size: 36,
    caps: true,
    tracking: 0.06,
  },
  {
    name: "Highlight",
    text: "Featured",
    font: "instrument-italic",
    size: 68,
    color: "paper",
    bg: "ink",
  },
  {
    name: "Pull quote",
    text: "“Quiet light”",
    font: "newsreader-italic",
    size: 76,
    leading: 1.15,
  },
]);

/* Custom grid builder with interactive cell merging */

const isCustomOpen = ref(false);
const cols = ref(doc.value!.rows ? 3 : 2);
const rows = ref(doc.value!.rows ? doc.value!.rows : 2);
const gap = ref(24);
const margin = ref(doc.value!.rows ? 0 : 72);
const maxTracks = computed(() => (doc.value!.rows ? 6 : 4));
const cellGrid = useTemplateRef("cellGrid");
const announcement = ref("");

const cells = ref<GridCell[]>(gridCells(cols.value, rows.value));
/** First cell tapped when merging two cells into a span. */
const mergeAnchor = ref<number>();

watch([cols, rows], ([c, r]) => {
  cells.value = gridCells(c, r);
  mergeAnchor.value = undefined;
  announcement.value = `Grid set to ${c} by ${r} (${c * r} slots).`;
});

watch(
  () => doc.value?.rows,
  (gridRows) => {
    cols.value = gridRows ? 3 : 2;
    rows.value = gridRows ?? 2;
    margin.value = gridRows ? 0 : 72;
  },
);

const isMerged = computed(() => cells.value.length !== cols.value * rows.value);

async function focusCell(index: number): Promise<void> {
  await nextTick();
  cellGrid.value?.querySelectorAll<HTMLButtonElement>("button")[index]?.focus();
}

function resetCells(): void {
  cells.value = gridCells(cols.value, rows.value);
  mergeAnchor.value = undefined;
  announcement.value = `Reset to ${cells.value.length} separate slots.`;
}

function clickCell(index: number): void {
  const clicked = cells.value[index];

  if (!clicked) {
    return;
  }

  // Clicking a merged span splits it back into individual cells.
  if (mergeAnchor.value === undefined && (clicked[2] > 1 || clicked[3] > 1)) {
    const { cells: next, focus } = splitCell(cells.value, index);
    cells.value = next;
    announcement.value = `Split slot into ${clicked[2] * clicked[3]} cells. ${next.length} slots total.`;
    void focusCell(focus);

    return;
  }

  if (mergeAnchor.value === undefined) {
    mergeAnchor.value = index;
    announcement.value = `Selected row ${clicked[1] + 1}, column ${clicked[0] + 1}. Choose another cell to merge.`;

    return;
  }

  if (mergeAnchor.value === index) {
    mergeAnchor.value = undefined;
    announcement.value = "Merge cancelled.";

    return;
  }

  const { cells: next, merged, focus } = mergeCells(cells.value, mergeAnchor.value, index);
  cells.value = next;
  mergeAnchor.value = undefined;
  announcement.value = `Merged into a ${merged[2]} by ${merged[3]} slot. ${next.length} slots total.`;
  void focusCell(focus);
}

function applyCustom(): void {
  useLayout(customLayout(cols.value, rows.value, margin.value, gap.value, cells.value));
}

function stepTrack(which: "cols" | "rows", delta: number): void {
  const target = which === "cols" ? cols : rows;
  target.value = Math.max(1, Math.min(maxTracks.value, target.value + delta));
}
</script>

<template>
  <div class="grid gap-6">
    <div class="grid gap-2.5">
      <h2 class="heading">{{ doc!.rows ? "Photos on the grid" : "Photos on this slide" }}</h2>
      <div class="grid grid-cols-5 gap-2">
        <button
          v-for="layout in presets"
          :key="layout.name"
          type="button"
          class="choice grid place-items-center bg-petal p-1.5"
          :aria-label="layout.name"
          :title="layout.name"
          @click="useLayout(layout)"
        >
          <span
            class="block w-full border border-plum/25 bg-white"
            :class="layout.margin > 0 && 'p-[8%]'"
            :style="{ aspectRatio: String(areaRatio) }"
          >
            <span class="relative block size-full">
              <span
                v-for="([x, y, w, h], i) in layout.places"
                :key="i"
                class="absolute border-white bg-plum/75 bg-clip-padding"
                :style="{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${w * 100}%`,
                  height: `${h * 100}%`,
                  borderWidth: layout.gap > 0 ? '1px' : '0',
                }"
              />
            </span>
          </span>
        </button>
      </div>

      <div class="grid gap-2">
        <button type="button" class="btn btn-soft" @click="addFrame()">
          <Icon name="photos" />
          Add a photo frame
        </button>
        <button
          type="button"
          class="btn justify-between"
          :class="isCustomOpen ? 'bg-plum text-white' : 'btn-soft'"
          :aria-expanded="isCustomOpen"
          @click="isCustomOpen = !isCustomOpen"
        >
          <span class="flex items-center gap-2">
            <Icon name="grid" />
            Custom grid
          </span>
          <Icon name="down" class="transition-transform" :class="isCustomOpen && 'rotate-180'" />
        </button>
      </div>

      <div v-if="isCustomOpen" class="grid gap-2.5 rounded-xl border border-line bg-petal/60 p-3">
        <div class="grid grid-cols-2 gap-2.5">
          <div class="grid gap-1">
            <span class="text-xs font-semibold text-plum-soft">Columns</span>
            <div class="flex items-center justify-between rounded-lg bg-white px-1.5 py-1">
              <button
                type="button"
                class="grid size-7 place-items-center rounded-md font-bold hover:bg-petal disabled:opacity-35"
                aria-label="Fewer columns"
                :disabled="cols <= 1"
                @click="stepTrack('cols', -1)"
              >
                −
              </button>
              <span class="text-sm font-semibold tabular-nums">{{ cols }}</span>
              <button
                type="button"
                class="grid size-7 place-items-center rounded-md font-bold hover:bg-petal disabled:opacity-35"
                aria-label="More columns"
                :disabled="cols >= maxTracks"
                @click="stepTrack('cols', 1)"
              >
                +
              </button>
            </div>
          </div>
          <div class="grid gap-1">
            <span class="text-xs font-semibold text-plum-soft">Rows</span>
            <div class="flex items-center justify-between rounded-lg bg-white px-1.5 py-1">
              <button
                type="button"
                class="grid size-7 place-items-center rounded-md font-bold hover:bg-petal disabled:opacity-35"
                aria-label="Fewer rows"
                :disabled="rows <= 1"
                @click="stepTrack('rows', -1)"
              >
                −
              </button>
              <span class="text-sm font-semibold tabular-nums">{{ rows }}</span>
              <button
                type="button"
                class="grid size-7 place-items-center rounded-md font-bold hover:bg-petal disabled:opacity-35"
                aria-label="More rows"
                :disabled="rows >= maxTracks"
                @click="stepTrack('rows', 1)"
              >
                +
              </button>
            </div>
          </div>
        </div>

        <div class="grid gap-1">
          <Slider v-model="gap" label="Gap" :min="0" :max="64" :step="4" :shown="`${gap}px`" />
          <Slider
            v-model="margin"
            label="Margin"
            :min="0"
            :max="120"
            :step="8"
            :shown="`${margin}px`"
          />
        </div>

        <div class="grid gap-1.5">
          <div class="flex items-center justify-between gap-2 text-xs text-plum-soft">
            <span>
              {{
                mergeAnchor !== undefined
                  ? "Tap another cell to merge"
                  : "Tap two cells to merge, or tap a merged cell to split"
              }}
            </span>
            <button
              v-if="isMerged"
              type="button"
              class="font-semibold text-plum underline underline-offset-2"
              @click="resetCells"
            >
              Reset
            </button>
          </div>
          <p class="sr-only" aria-live="polite">{{ announcement }}</p>
          <div
            ref="cellGrid"
            class="relative mx-auto overflow-hidden rounded-lg border border-plum/20 bg-white"
            :style="{
              aspectRatio: String(areaRatio),
              width: areaRatio >= 1 ? '100%' : '9.25rem',
            }"
          >
            <div
              class="relative size-full overflow-hidden"
              :style="{ padding: margin > 0 ? `${Math.max(4, Math.round(margin / 12))}px` : '0' }"
            >
              <div
                class="relative size-full"
                :style="{
                  width: gap > 0 ? `calc(100% + ${Math.max(2, Math.round(gap / 12))}px)` : '100%',
                  height: gap > 0 ? `calc(100% + ${Math.max(2, Math.round(gap / 12))}px)` : '100%',
                  marginLeft: gap > 0 ? `-${Math.max(1, Math.round(gap / 24))}px` : '0',
                  marginTop: gap > 0 ? `-${Math.max(1, Math.round(gap / 24))}px` : '0',
                }"
              >
                <button
                  v-for="([x, y, w, h], i) in cells"
                  :key="`${x}-${y}-${w}-${h}`"
                  type="button"
                  class="absolute grid place-items-center border-white bg-clip-padding text-white transition-colors"
                  :class="
                    mergeAnchor === i
                      ? 'bg-tomato ring-2 ring-white ring-inset'
                      : w > 1 || h > 1
                        ? 'bg-plum hover:bg-plum/90'
                        : 'bg-plum/80 hover:bg-plum'
                  "
                  :style="{
                    left: `${(x / cols) * 100}%`,
                    top: `${(y / rows) * 100}%`,
                    width: `${(w / cols) * 100}%`,
                    height: `${(h / rows) * 100}%`,
                    borderWidth: gap > 0 ? `${Math.max(1, Math.round(gap / 24))}px` : '0',
                  }"
                  :aria-pressed="mergeAnchor === i"
                  :aria-label="`Cell ${i + 1}, row ${y + 1}, column ${x + 1}, ${w} by ${h}`"
                  @click="clickCell(i)"
                >
                  <span class="text-xs font-bold">{{ i + 1 }}</span>
                </button>
              </div>
            </div>
            <!-- Overlay Instagram 3xN profile post seam guides when editing a profile grid. -->
            <template v-if="doc!.rows">
              <span
                v-for="cut in COLUMNS - 1"
                :key="`col-${cut}`"
                class="pointer-events-none absolute inset-y-0 w-px border-l border-dashed border-white/75"
                :style="{ left: `${(cut / COLUMNS) * 100}%` }"
              />
              <span
                v-for="cut in doc!.rows - 1"
                :key="`row-${cut}`"
                class="pointer-events-none absolute inset-x-0 h-px border-t border-dashed border-white/75"
                :style="{ top: `${(cut / doc!.rows) * 100}%` }"
              />
            </template>
          </div>
        </div>

        <p v-if="doc!.rows" class="text-[0.75rem] leading-snug text-plum-soft">
          Exports numbered from bottom-right first so your Instagram upload lands in order.
        </p>

        <button type="button" class="btn btn-main" @click="applyCustom">
          Apply {{ cols }}×{{ rows }} grid ({{ cells.length }}
          {{ cells.length === 1 ? "slot" : "slots" }})
        </button>
      </div>
    </div>

    <div class="grid gap-2.5">
      <h2 class="heading">Text</h2>
      <div class="grid grid-cols-2 gap-2.5">
        <button
          v-for="{ name, ...text } in texts"
          :key="name"
          type="button"
          class="choice grid h-20 content-center justify-items-center gap-1 overflow-hidden bg-petal px-2"
          @click="addText(text)"
        >
          <span
            class="max-w-full truncate rounded-md px-2 py-0.5 leading-tight"
            :class="text.bg && 'bg-plum text-white'"
            :style="{ font: cssFont(text.font, text.caps ? 17 : 21) }"
            >{{ text.text }}</span
          >
          <span class="text-[0.8125rem] text-plum-soft">{{ name }}</span>
        </button>
      </div>
      <button
        v-if="firstExif"
        type="button"
        class="btn btn-soft"
        @click="
          addText({
            text: firstExif,
            font: 'mono',
            size: 32,
            caps: true,
            tracking: 0.04,
          })
        "
      >
        <Icon name="camera" />
        Camera EXIF
      </button>
    </div>

    <div v-for="group in DRAWINGS" :key="group.name" class="grid gap-2.5">
      <h2 class="heading">{{ group.name }}</h2>
      <div class="grid grid-cols-4 gap-2.5">
        <button
          v-for="mark in group.marks"
          :key="mark"
          type="button"
          class="choice grid aspect-square place-items-center"
          :class="
            group.name === 'Paper & print'
              ? 'bg-petal/55 ring-1 ring-inset ring-plum/10'
              : 'bg-petal'
          "
          :aria-label="MARKS[mark].name"
          :title="MARKS[mark].name"
          @click="addMark(mark)"
        >
          <MarkThumb :mark="mark" />
        </button>
      </div>
    </div>
  </div>
</template>
