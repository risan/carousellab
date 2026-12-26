<script setup lang="ts">
import { computed } from "vue";
import { designOf, whenOf } from "../lib/designs";
import { cssFont } from "../lib/fonts";
import { DRAWINGS, MARKS } from "../lib/marks";
import Icon from "./Icon.vue";
import MarkThumb from "./MarkThumb.vue";
import { addFrame, addMark, addText, doc, photos } from "./state";

const fonts = computed(() => designOf(doc.value!.design).fonts);
const when = computed(() => whenOf(doc.value!.photos.flatMap((id) => photos.get(id)?.meta ?? [])));
const texts = computed(() => [
  { name: "A big line", text: "Say something", font: fonts.value[0], size: 130, leading: 1 },
  { name: "A caption", text: "A small story about this", font: fonts.value[1], size: 44 },
  { name: "The date", text: when.value, font: fonts.value[1], size: 44 },
  { name: "Handwriting", text: "with love", font: "caveat", size: 96, rot: -4 },
  { name: "Elegant", text: "La vie", font: "bodoni-italic", size: 150, leading: 1 },
  { name: "Loud", text: "OH WOW", font: "anton", size: 190, leading: 1 },
]);
</script>

<template>
  <div class="grid gap-6">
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

    <button type="button" class="btn btn-soft" @click="addFrame">
      <Icon name="photos" />
      Add a photo frame
    </button>

    <div class="grid gap-2.5">
      <h2 class="heading">Drawings</h2>
      <div class="grid grid-cols-4 gap-2.5">
        <button
          v-for="mark in DRAWINGS"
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
