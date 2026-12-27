<script setup lang="ts">
import { computed, useTemplateRef } from "vue";
import { FONTS, cssFont } from "../lib/fonts";
import { FAVORITES } from "../lib/films";
import { FRAMES } from "../lib/frames";
import { MARKS } from "../lib/marks";
import type { FrameKind, PhotoLayer, TextLayer } from "../lib/types";
import FrameThumb from "./FrameThumb.vue";
import Icon from "./Icon.vue";
import PaintPicker from "./PaintPicker.vue";
import Slider from "./Slider.vue";
import {
  commit,
  copyLayer,
  doc,
  fillGrid,
  refocus,
  removeLayer,
  reorder,
  selected,
  selectedId,
  setTitle,
  spanSlides,
  usePhoto,
} from "./state";
import Thumb from "./Thumb.vue";

const adjusting = defineModel<boolean>("adjusting", { required: true });
const field = useTemplateRef("field");
defineExpose({ focusText: () => field.value?.focus() });

const photo = computed(() => (selected.value?.type === "photo" ? selected.value : undefined));
const text = computed(() => (selected.value?.type === "text" ? selected.value : undefined));
const mark = computed(() => (selected.value?.type === "mark" ? selected.value : undefined));
const name = computed(() =>
  photo.value ? "Photo" : text.value ? "Text" : MARKS[mark.value!.mark].name,
);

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
  }
}

function set<K extends keyof TextLayer>(layer: TextLayer, key: K, value: TextLayer[K]): void {
  layer[key] = value;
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
</script>

<template>
  <div v-if="selected" class="grid gap-5">
    <div class="flex items-center gap-1">
      <h2 class="mr-auto text-base font-semibold">{{ name }}</h2>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Make a copy"
        title="Make a copy"
        @click="copyLayer"
      >
        <Icon name="copy" />
      </button>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Bring to the front"
        title="Bring to the front"
        @click="reorder('front')"
      >
        <Icon name="front" />
      </button>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Send to the back"
        title="Send to the back"
        @click="reorder('back')"
      >
        <Icon name="back" />
      </button>
      <button
        type="button"
        class="btn btn-bare px-2.5"
        aria-label="Delete"
        title="Delete"
        @click="removeLayer()"
      >
        <Icon name="trash" />
      </button>
      <button type="button" class="btn btn-soft px-3" @click="selectedId = undefined">Done</button>
    </div>

    <template v-if="photo">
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

      <div class="grid gap-2.5">
        <h3 class="heading">Frame</h3>
        <div class="grid grid-cols-4 gap-2.5">
          <button
            v-for="(label, frame) in FRAMES"
            :key="frame"
            type="button"
            class="choice text-center"
            :aria-pressed="photo.frame === frame"
            @click="chooseFrame(photo, frame as FrameKind)"
          >
            <FrameThumb :frame="frame as FrameKind" />
            <span class="mt-1 block text-[0.8125rem] leading-tight">{{ label }}</span>
          </button>
        </div>
        <label class="flex min-h-9 items-center gap-2.5 text-sm">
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

      <div class="grid gap-2.5">
        <h3 class="heading">Photo</h3>
        <div class="flex gap-2.5 overflow-x-auto p-1">
          <button
            v-for="id in doc!.photos"
            :key="id"
            type="button"
            class="choice size-16 shrink-0"
            :aria-pressed="photo.photo === id"
            aria-label="Use this photo"
            @click="usePhoto(photo, id)"
          >
            <Thumb :photo="id" class="size-full rounded-[0.6rem]" />
          </button>
        </div>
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
        <div class="grid max-h-56 grid-cols-2 gap-1.5 overflow-y-auto p-1">
          <button
            v-for="(font, id) in FONTS"
            :key="id"
            type="button"
            class="choice h-11 truncate bg-petal px-3 text-left"
            :aria-pressed="text.font === id"
            :style="{ font: cssFont(String(id), 19) }"
            @click="set(text, 'font', String(id))"
          >
            {{ font.name }}
          </button>
        </div>
      </div>

      <PaintPicker v-model="text.color" />

      <div class="flex gap-2">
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
  </div>
</template>
