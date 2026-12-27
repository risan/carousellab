<script setup lang="ts">
import { computed } from "vue";
import { designOf, whenOf } from "../lib/designs";
import { cssFont } from "../lib/fonts";
import { DRAWINGS, MARKS } from "../lib/marks";
import Icon from "./Icon.vue";
import MarkThumb from "./MarkThumb.vue";
import { LAYOUTS } from "../lib/layouts";
import { addFrame, addMark, addText, doc, photos, useLayout } from "./state";

const fonts = computed(() => designOf(doc.value!.design).fonts);
const when = computed(() => whenOf(doc.value!.photos.flatMap((id) => photos.get(id)?.meta ?? [])));
const texts = computed(() => [
  { name: "A big line", text: "Your words", font: fonts.value[0], size: 130, leading: 1 },
  { name: "A caption", text: "Your caption", font: fonts.value[1], size: 44 },
  { name: "The date", text: when.value, font: fonts.value[1], size: 44 },
  { name: "Handwriting", text: "note to self", font: "caveat", size: 96, rot: -4 },
  { name: "Elegant", text: "et cetera", font: "bodoni-italic", size: 150, leading: 1 },
  { name: "Loud", text: "LOUD", font: "anton", size: 190, leading: 1 },
]);
</script>

<template>
  <div class="grid gap-6">
    <div class="grid gap-2.5">
      <h2 class="heading">{{ doc!.rows ? "Photos on the grid" : "Photos on this slide" }}</h2>
      <div class="grid grid-cols-5 gap-2">
        <button
          v-for="layout in LAYOUTS"
          :key="layout.name"
          type="button"
          class="choice bg-petal p-2"
          :aria-label="layout.name"
          :title="layout.name"
          @click="useLayout(layout)"
        >
          <span
            class="block aspect-4/5 border border-plum/25 bg-white"
            :class="layout.margin > 0 && 'p-[8%]'"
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
      <button type="button" class="btn btn-soft" @click="addFrame()">
        <Icon name="photos" />
        Add a photo frame
      </button>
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
            :style="{ font: cssFont(text.font, 24) }"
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
