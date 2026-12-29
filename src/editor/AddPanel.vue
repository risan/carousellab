<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { designOf, whenOf } from "../lib/designs";
import { cssFont } from "../lib/fonts";
import { GRID_LAYOUTS, LAYOUTS, customLayout, type GridCell } from "../lib/layouts";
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

  return "35mm · f/2 · 1/500s · ISO 400";
});
const presets = computed(() => (doc.value!.rows ? GRID_LAYOUTS : LAYOUTS));

const texts = computed(() => [
  { name: "A big line", text: "Your words", font: fonts.value[0], size: 130, leading: 1 },
  { name: "A caption", text: "Your caption", font: fonts.value[1], size: 44 },
  { name: "The date", text: when.value, font: fonts.value[1], size: 44 },
  {
    name: "Camera EXIF",
    text: firstExif.value,
    font: "mono",
    size: 32,
    caps: true,
    tracking: 0.04,
  },
  { name: "Handwriting", text: "note to self", font: "caveat", size: 96, rot: -4 },
  { name: "Elegant", text: "et cetera", font: "bodoni-italic", size: 150, leading: 1 },
  { name: "Loud", text: "LOUD", font: "anton", size: 190, leading: 1 },
]);

/* Custom grid builder with interactive cell merging */

const isCustomOpen = ref(false);
const cols = ref(doc.value!.rows ? 3 : 2);
const rows = ref(doc.value!.rows ? doc.value!.rows : 2);
const gap = ref(24);
const margin = ref(doc.value!.rows ? 0 : 72);
const maxTracks = computed(() => (doc.value!.rows ? 6 : 4));

const makeCells = (c: number, r: number): GridCell[] =>
  Array.from({ length: c * r }, (_, i): GridCell => [i % c, Math.floor(i / c), 1, 1]);

const cells = ref<GridCell[]>(makeCells(cols.value, rows.value));
/** First cell tapped when merging two cells into a span. */
const mergeAnchor = ref<number>();

watch([cols, rows], ([c, r]) => {
  cells.value = makeCells(c, r);
  mergeAnchor.value = undefined;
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

function resetCells(): void {
  cells.value = makeCells(cols.value, rows.value);
  mergeAnchor.value = undefined;
}

function clickCell(index: number): void {
  const clicked = cells.value[index];

  if (!clicked) {
    return;
  }

  // Clicking a merged span splits it back into individual cells.
  if (mergeAnchor.value === undefined && (clicked[2] > 1 || clicked[3] > 1)) {
    const [cx, cy, cw, ch] = clicked;
    const split: GridCell[] = [];

    for (let ry = cy; ry < cy + ch; ry++) {
      for (let rx = cx; rx < cx + cw; rx++) {
        split.push([rx, ry, 1, 1]);
      }
    }

    cells.value = cells.value
      .toSpliced(index, 1, ...split)
      .toSorted((a, b) => a[1] - b[1] || a[0] - b[0]);

    return;
  }

  if (mergeAnchor.value === undefined) {
    mergeAnchor.value = index;

    return;
  }

  if (mergeAnchor.value === index) {
    mergeAnchor.value = undefined;

    return;
  }

  const first = cells.value[mergeAnchor.value]!;
  let minX = Math.min(first[0], clicked[0]);
  let minY = Math.min(first[1], clicked[1]);
  let maxX = Math.max(first[0] + first[2], clicked[0] + clicked[2]);
  let maxY = Math.max(first[1] + first[3], clicked[1] + clicked[3]);

  // Grow the bounding box until no remaining cell straddles its edges.
  for (;;) {
    let grew = false;

    for (const [x, y, w, h] of cells.value) {
      if (x + w <= minX || x >= maxX || y + h <= minY || y >= maxY) {
        continue;
      }

      if (x < minX || y < minY || x + w > maxX || y + h > maxY) {
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x + w);
        maxY = Math.max(maxY, y + h);
        grew = true;
      }
    }

    if (!grew) {
      break;
    }
  }

  const kept = cells.value.filter(
    ([x, y, w, h]) => x + w <= minX || x >= maxX || y + h <= minY || y >= maxY,
  );
  cells.value = [...kept, [minX, minY, maxX - minX, maxY - minY] as GridCell].toSorted(
    (a, b) => a[1] - b[1] || a[0] - b[0],
  );
  mergeAnchor.value = undefined;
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
          class="choice bg-petal p-2"
          :aria-label="layout.name"
          :title="layout.name"
          @click="useLayout(layout)"
        >
          <span
            class="block border border-plum/25 bg-white"
            :class="[doc!.rows ? 'aspect-3/4' : 'aspect-4/5', layout.margin > 0 && 'p-[8%]']"
          >
            <span class="relative block size-full">
              <span
                v-for="([x, y, w, h], i) in layout.places"
                :key="i"
                class="absolute border border-white bg-plum/70 bg-clip-padding"
                :style="{
                  left: `${x * 100}%`,
                  top: `${y * 100}%`,
                  width: `${w * 100}%`,
                  height: `${h * 100}%`,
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
          class="btn"
          :class="isCustomOpen ? 'bg-plum text-white' : 'btn-soft'"
          :aria-expanded="isCustomOpen"
          @click="isCustomOpen = !isCustomOpen"
        >
          <Icon name="grid" />
          Custom grid
        </button>
      </div>

      <div v-if="isCustomOpen" class="grid gap-3 rounded-xl border border-line bg-petal/60 p-3.5">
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
          <div
            class="mx-auto w-full max-w-44 rounded-lg border border-plum/20 bg-white transition-all"
            :class="doc!.rows ? 'aspect-3/4' : 'aspect-4/5'"
            :style="{ padding: `${Math.round(margin / 10)}px` }"
          >
            <div class="relative size-full">
              <button
                v-for="([x, y, w, h], i) in cells"
                :key="`${x}-${y}-${w}-${h}`"
                type="button"
                class="absolute rounded-[3px] border border-white transition-colors"
                :class="
                  mergeAnchor === i
                    ? 'bg-tomato text-white'
                    : w > 1 || h > 1
                      ? 'bg-plum text-white/90 hover:bg-plum/85'
                      : 'bg-plum/55 text-white/90 hover:bg-plum/75'
                "
                :style="{
                  left: `${(x / cols) * 100}%`,
                  top: `${(y / rows) * 100}%`,
                  width: `${(w / cols) * 100}%`,
                  height: `${(h / rows) * 100}%`,
                  borderWidth: `${Math.max(1, Math.round(gap / 16))}px`,
                }"
                :aria-label="`Cell ${i + 1}, ${w} by ${h}`"
                @click="clickCell(i)"
              >
                <span class="text-[0.6875rem] font-semibold">{{ i + 1 }}</span>
              </button>
            </div>
          </div>
        </div>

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
            class="max-w-full truncate leading-tight"
            :style="{ font: cssFont(text.font, text.font === 'mono' ? 15 : 24) }"
            >{{ text.text }}</span
          >
          <span class="text-[0.8125rem] text-plum-soft">{{ name }}</span>
        </button>
      </div>
    </div>

    <div v-for="group in DRAWINGS" :key="group.name" class="grid gap-2.5">
      <h2 class="heading">{{ group.name }}</h2>
      <div class="grid grid-cols-4 gap-2.5">
        <button
          v-for="mark in group.marks"
          :key="mark"
          type="button"
          class="choice grid aspect-square place-items-center bg-petal"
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
