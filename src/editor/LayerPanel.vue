<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { contrast as contrastRatio } from "../lib/color";
import { FAVORITES } from "../lib/films";
import { FONTS, cssFont } from "../lib/fonts";
import { FRAMES } from "../lib/frames";
import { MARKS } from "../lib/marks";
import { formatExif } from "../lib/photos";
import { colorOf } from "../lib/render";
import type { FrameKind, Paint, PhotoAdjust, PhotoLayer, TextLayer } from "../lib/types";
import FrameThumb from "./FrameThumb.vue";
import Icon from "./Icon.vue";
import PaintPicker from "./PaintPicker.vue";
import PhotoPicker from "./PhotoPicker.vue";
import PlaceFields from "./PlaceFields.vue";
import Slider from "./Slider.vue";
import {
  commit,
  doc,
  fillGrid,
  photos,
  refocus,
  selected,
  selectedId,
  setTitle,
  spanSlides,
  stampExif,
  toggleLock,
} from "./state";

const adjusting = defineModel<boolean>("adjusting", { required: true });
const field = useTemplateRef("field");
defineExpose({ focusText: () => field.value?.focus() });

const photo = computed(() => (selected.value?.type === "photo" ? selected.value : undefined));
const text = computed(() => (selected.value?.type === "text" ? selected.value : undefined));
const mark = computed(() => (selected.value?.type === "mark" ? selected.value : undefined));
const name = computed(() =>
  photo.value ? "Photo" : text.value ? "Text" : (MARKS[mark.value!.mark]?.name ?? "Drawing"),
);
const photoExif = computed(() => {
  const id = photo.value?.photo;

  return id ? formatExif(photos.get(id)?.meta.exif) : "";
});
const hasAdjust = computed(() => {
  const a = photo.value?.adjust;

  return Boolean(a && (a.exposure || a.contrast || a.warmth));
});

const exposure = computed({
  get: () => photo.value?.adjust?.exposure ?? 0,
  set: (v) => setAdjust("exposure", v),
});
const contrast = computed({
  get: () => photo.value?.adjust?.contrast ?? 0,
  set: (v) => setAdjust("contrast", v),
});
const warmth = computed({
  get: () => photo.value?.adjust?.warmth ?? 0,
  set: (v) => setAdjust("warmth", v),
});

function setAdjust(key: keyof PhotoAdjust, value: number): void {
  const layer = photo.value;

  if (!layer) {
    return;
  }

  const next: PhotoAdjust = { ...layer.adjust, [key]: value || undefined };

  if (!next.exposure && !next.contrast && !next.warmth) {
    delete layer.adjust;
  } else {
    layer.adjust = next;
  }
}

function resetAdjust(): void {
  if (photo.value) {
    delete photo.value.adjust;
    commit();
  }
}

function setFit(layer: PhotoLayer, fit: "cover" | "contain"): void {
  if ((layer.fit ?? "cover") === fit) {
    return;
  }

  layer.fit = fit === "cover" ? undefined : "contain";
  layer.zoom = 1;

  if (fit === "contain") {
    layer.fx = 0.5;
    layer.fy = 0.5;
  } else {
    refocus(layer);
  }

  commit();
}

function toggleFlip(layer: PhotoLayer, axis: "flipX" | "flipY"): void {
  layer[axis] = layer[axis] ? undefined : true;
  commit();
}

function chooseFrame(layer: PhotoLayer, frame: FrameKind): void {
  layer.frame = frame;
  layer.shadow = ["print", "instant", "stamp", "torn", "mat"].includes(frame);
  refocus(layer);
  commit();
}

function write(layer: TextLayer, value: string): void {
  if (layer.role === "title") {
    setTitle(value);
  } else {
    layer.text = value;

    if (layer.follows?.exif) {
      delete layer.follows;
    }
  }
}

function set<K extends keyof TextLayer>(layer: TextLayer, key: K, value: TextLayer[K]): void {
  layer[key] = value;
  commit();
}

function toggleTextBg(layer: TextLayer): void {
  if (layer.bg) {
    delete layer.bg;
  } else {
    const palette = doc.value!.palette;
    const fg = colorOf(layer.color, palette);
    const isRole = layer.color in palette;
    // Fixed-colour text gets a fixed background so switching palettes never hides it.
    const choices: Paint[] = isRole
      ? ["paper", "ink", "#ffffff", "#141414"]
      : ["#ffffff", "#141414"];
    layer.bg = choices.reduce((best, candidate) =>
      contrastRatio(fg, colorOf(candidate, palette)) > contrastRatio(fg, colorOf(best, palette))
        ? candidate
        : best,
    );
  }

  commit();
}

function setFilm(layer: PhotoLayer, value: string): void {
  layer.film = value === "same" ? undefined : value === "none" ? "" : value;
  commit();
}

const FILLS = [
  ["post", "1 post"],
  ["row", "1 row"],
  ["grid", "All posts"],
] as const;
const ALIGN = [
  ["left", "alignLeft"],
  ["center", "alignCenter"],
  ["right", "alignRight"],
] as const;
const signed = (v: number) => (v > 0 ? `+${v}` : `${v}`);
</script>

<template>
  <div v-if="selected" class="grid gap-5">
    <div class="flex items-center gap-1">
      <h2 class="mr-auto text-base font-semibold">{{ name }}</h2>
      <button type="button" class="btn btn-soft px-3" @click="selectedId = undefined">Done</button>
    </div>

    <div v-if="selected.locked" class="grid gap-3 rounded-xl bg-petal p-3 text-sm">
      This layer is locked, so nothing changes by accident.
      <button type="button" class="btn bg-white" @click="toggleLock(selected)">
        <Icon name="unlock" />
        Unlock
      </button>
    </div>

    <template v-else-if="photo">
      <button
        type="button"
        class="btn"
        :class="adjusting ? 'btn-main' : 'btn-soft'"
        :aria-pressed="adjusting"
        :disabled="!photo.photo"
        @click="adjusting = !adjusting"
      >
        <Icon name="move" />
        {{ adjusting ? "Drag the photo, then tap here" : "Move the photo inside its frame" }}
      </button>
      <Slider
        v-model="photo.zoom"
        label="Zoom"
        :min="1"
        :max="4"
        :step="0.01"
        :shown="`${photo.zoom.toFixed(1)}×`"
      />

      <div class="grid grid-cols-[1fr_auto_auto] gap-2">
        <div class="grid grid-cols-2 gap-1 rounded-xl bg-petal p-1">
          <button
            type="button"
            class="h-8 rounded-lg text-sm font-semibold"
            :class="(photo.fit ?? 'cover') === 'cover' && 'bg-white shadow-sm'"
            :aria-pressed="(photo.fit ?? 'cover') === 'cover'"
            @click="setFit(photo, 'cover')"
          >
            Fill
          </button>
          <button
            type="button"
            class="h-8 rounded-lg text-sm font-semibold"
            :class="photo.fit === 'contain' && 'bg-white shadow-sm'"
            :aria-pressed="photo.fit === 'contain'"
            @click="setFit(photo, 'contain')"
          >
            Fit
          </button>
        </div>
        <button
          type="button"
          class="choice grid size-10 place-items-center bg-petal"
          aria-label="Flip horizontally"
          title="Flip horizontally"
          :aria-pressed="Boolean(photo.flipX)"
          @click="toggleFlip(photo, 'flipX')"
        >
          <Icon name="flipH" />
        </button>
        <button
          type="button"
          class="choice grid size-10 place-items-center bg-petal"
          aria-label="Flip vertically"
          title="Flip vertically"
          :aria-pressed="Boolean(photo.flipY)"
          @click="toggleFlip(photo, 'flipY')"
        >
          <Icon name="flipV" />
        </button>
      </div>

      <details class="group border-t border-line pt-4">
        <summary class="heading flex items-center justify-between">
          <span>
            Light and colour
            <span v-if="hasAdjust" class="ml-1 font-normal text-tomato">•</span>
          </span>
          <Icon name="down" class="transition-transform group-open:rotate-180" />
        </summary>
        <div class="grid gap-1.5 pt-3">
          <Slider
            v-model="exposure"
            label="Exposure"
            :min="-50"
            :max="50"
            :shown="signed(exposure)"
          />
          <Slider
            v-model="contrast"
            label="Contrast"
            :min="-50"
            :max="50"
            :shown="signed(contrast)"
          />
          <Slider v-model="warmth" label="Warmth" :min="-50" :max="50" :shown="signed(warmth)" />
          <button v-if="hasAdjust" type="button" class="btn btn-soft mt-1" @click="resetAdjust">
            Reset light and colour
          </button>
        </div>
      </details>

      <div class="grid gap-2.5">
        <h3 class="heading">Frame</h3>
        <div class="grid grid-cols-4 items-start gap-2.5">
          <button
            v-for="(label, frame) in FRAMES"
            :key="frame"
            type="button"
            class="choice p-0.5 text-center"
            :aria-pressed="photo.frame === frame"
            @click="chooseFrame(photo, frame as FrameKind)"
          >
            <FrameThumb :frame="frame as FrameKind" />
            <span class="mt-1 block text-[0.8125rem] leading-tight">{{ label }}</span>
          </button>
        </div>
        <label class="mt-1 flex min-h-9 items-center gap-2.5 border-t border-line pt-3 text-sm">
          <input
            v-model="photo.shadow"
            type="checkbox"
            class="size-5 accent-plum"
            @change="commit()"
          />
          Soft shadow
        </label>
      </div>

      <div v-if="doc!.rows" class="grid gap-2.5">
        <h3 class="heading">Fill whole posts</h3>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="[part, label] in FILLS"
            :key="part"
            type="button"
            class="btn btn-soft"
            @click="fillGrid(photo, part)"
          >
            {{ label }}
          </button>
        </div>
      </div>
      <div v-else class="grid gap-2.5">
        <h3 class="heading">Fill whole slides</h3>
        <div class="grid grid-cols-3 gap-2">
          <button
            v-for="count in 3"
            :key="count"
            type="button"
            class="btn btn-soft"
            @click="spanSlides(photo, count)"
          >
            {{ count }} {{ count === 1 ? "slide" : "slides" }}
          </button>
        </div>
      </div>

      <div v-if="photo.photo" class="grid gap-1.5">
        <button type="button" class="btn btn-soft" :disabled="!photoExif" @click="stampExif(photo)">
          <Icon name="camera" />
          Add camera EXIF stamp
        </button>
        <p class="truncate px-1 text-xs text-plum-soft">
          {{ photoExif || "No camera EXIF metadata in this photo." }}
        </p>
      </div>

      <div class="grid gap-2.5">
        <h3 class="heading">Photo</h3>
        <PhotoPicker :layer="photo" />
      </div>

      <label class="grid gap-1.5">
        <span class="heading">Film of this photo</span>
        <select
          class="h-11 rounded-xl border border-line bg-white px-3 text-base"
          :value="photo.film === undefined ? 'same' : photo.film || 'none'"
          @change="setFilm(photo, ($event.target as HTMLSelectElement).value)"
        >
          <option value="same">The same as the others</option>
          <option value="none">No film</option>
          <option v-for="film in FAVORITES" :key="film.id" :value="film.id">{{ film.name }}</option>
        </select>
      </label>
    </template>

    <template v-else-if="text">
      <label class="grid gap-1.5">
        <span class="sr-only">Text</span>
        <textarea
          id="layer-text"
          ref="field"
          rows="2"
          class="rounded-xl border border-line px-3 py-2 text-base"
          :value="text.text"
          @input="write(text, ($event.target as HTMLTextAreaElement).value)"
          @change="commit()"
        />
        <span v-if="text.role === 'title'" class="text-sm text-plum-soft"
          >This is the title. It changes in all places.</span
        >
      </label>

      <div class="grid gap-2">
        <h3 class="heading">Font</h3>
        <div
          class="grid max-h-52 grid-cols-2 gap-1.5 overflow-y-auto rounded-xl border border-line bg-petal/35 p-1.5"
        >
          <button
            v-for="(font, id) in FONTS"
            :key="id"
            type="button"
            class="choice h-10 truncate bg-white px-2.5 text-left"
            :aria-pressed="text.font === id"
            :style="{ font: cssFont(String(id), 17) }"
            @click="set(text, 'font', String(id))"
          >
            {{ font.name }}
          </button>
        </div>
      </div>

      <PaintPicker v-model="text.color" label="Text colour" />

      <div class="grid gap-2.5">
        <label class="flex min-h-8 items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            class="size-5 accent-plum"
            :checked="Boolean(text.bg)"
            @change="toggleTextBg(text)"
          />
          Background highlight
        </label>
        <PaintPicker v-if="text.bg" v-model="text.bg" label="Highlight colour" />
        <label class="flex min-h-8 items-center gap-2.5 text-sm">
          <input
            type="checkbox"
            class="size-5 accent-plum"
            :checked="Boolean(text.shadow)"
            @change="set(text, 'shadow', !text.shadow || undefined)"
          />
          Soft shadow
        </label>
      </div>

      <div class="flex items-center gap-2">
        <button
          v-for="[align, icon] in ALIGN"
          :key="align"
          type="button"
          class="choice grid h-10 flex-1 place-items-center bg-petal"
          :aria-label="`Align ${align}`"
          :aria-pressed="text.align === align"
          @click="set(text, 'align', align)"
        >
          <Icon :name="icon" />
        </button>
        <span class="h-6 w-px bg-line" aria-hidden="true" />
        <button
          type="button"
          class="choice h-10 flex-1 bg-petal font-semibold"
          aria-label="Capital letters"
          :aria-pressed="text.caps"
          @click="set(text, 'caps', !text.caps)"
        >
          AA
        </button>
      </div>
      <div class="grid gap-1">
        <Slider
          v-model="text.size"
          label="Size"
          :min="20"
          :max="doc!.rows ? 1600 : 600"
          @update:model-value="text.lines = 0"
        />
        <Slider
          v-model="text.leading"
          label="Space between lines"
          :min="0.7"
          :max="2"
          :step="0.01"
          :shown="text.leading.toFixed(2)"
        />
        <Slider
          v-model="text.tracking"
          label="Space between letters"
          :min="-0.08"
          :max="0.4"
          :step="0.005"
          :shown="`${Math.round(text.tracking * 100)}%`"
        />
      </div>
    </template>

    <PaintPicker v-else-if="mark" v-model="mark.color" />

    <PlaceFields v-if="!selected.locked" :layer="selected" />
  </div>
</template>
