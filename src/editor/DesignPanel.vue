<script setup lang="ts">
import { DESIGNS, GRIDS, blank } from "../lib/designs";
import { COLUMNS, FORMATS } from "../lib/formats";
import type { FormatId } from "../lib/types";
import AddPhotos from "./AddPhotos.vue";
import DesignThumb from "./DesignThumb.vue";
import Icon from "./Icon.vue";
import KindPicker from "./KindPicker.vue";
import {
  addPhotos,
  chooseDesign,
  commit,
  doc,
  setFormat,
  setKind,
  setRows,
  setTitle,
} from "./state";
</script>

<template>
  <div class="grid gap-5">
    <KindPicker
      class="not-side:order-first"
      :model-value="Boolean(doc!.rows)"
      @update:model-value="setKind"
    />

    <label class="grid gap-1.5">
      <span class="heading">Title</span>
      <input
        id="title"
        class="h-11 rounded-xl border border-line px-3 text-base"
        maxlength="80"
        :value="doc!.title"
        @input="setTitle(($event.target as HTMLInputElement).value)"
        @change="commit(false)"
      />
    </label>

    <div v-if="doc!.rows" class="grid gap-2">
      <h2 class="heading">Size</h2>
      <div class="grid grid-cols-3 gap-2">
        <button
          v-for="rows in 3"
          :key="rows"
          type="button"
          class="choice grid justify-items-center gap-1.5 bg-petal px-1 py-2.5 text-sm"
          :aria-pressed="doc!.rows === rows"
          @click="setRows(rows)"
        >
          <span class="grid h-10 grid-cols-3 content-center gap-0.5">
            <span
              v-for="tile in rows * COLUMNS"
              :key="tile"
              class="block h-3 w-[0.5625rem] rounded-[1px] bg-current"
            />
          </span>
          {{ rows * COLUMNS }} posts
        </button>
      </div>
    </div>
    <div v-else class="grid gap-2">
      <h2 class="heading">Shape</h2>
      <div class="grid grid-cols-4 gap-2">
        <button
          v-for="(format, id) in FORMATS"
          :key="id"
          type="button"
          class="choice grid justify-items-center gap-1.5 bg-petal px-1 py-2.5 text-sm"
          :aria-pressed="doc!.format === id"
          @click="setFormat(id as FormatId)"
        >
          <span class="grid h-8 place-items-center">
            <span
              class="block rounded-[3px] border-2 border-current"
              :style="{
                height: `${(format.height / 1920) * 32}px`,
                width: `${(1080 / 1920) * 32}px`,
              }"
            />
          </span>
          {{ format.name }}
          <span class="text-plum-soft">{{ format.ratio }}</span>
        </button>
      </div>
    </div>

    <div class="grid gap-2 not-side:order-first">
      <button
        type="button"
        class="choice mb-2 flex items-center gap-3 border-2 border-dashed border-plum/20 p-3 text-left text-sm"
        :aria-pressed="doc!.design === blank.id"
        :data-design="blank.id"
        @click="chooseDesign(blank.id)"
      >
        <Icon name="add" />
        <span>
          <span class="block font-semibold">{{ blank.name }}</span>
          <span class="block text-[0.8125rem] text-plum-soft">{{ blank.mood }}</span>
        </span>
      </button>
      <h2 class="heading">Designs, with your photos</h2>
      <div v-if="!doc!.photos.length" class="grid gap-3 rounded-xl bg-petal p-3 text-sm">
        Add photos to see finished designs with them.
        <AddPhotos class="btn bg-white" @files="addPhotos">
          <Icon name="add" />
          Add photos
        </AddPhotos>
      </div>
      <div v-else class="grid grid-cols-2 items-start gap-x-3 gap-y-4">
        <button
          v-for="design in doc!.rows ? GRIDS : DESIGNS"
          :key="design.id"
          type="button"
          class="choice block text-left"
          :aria-pressed="doc!.design === design.id"
          :data-design="design.id"
          @click="chooseDesign(design.id)"
        >
          <DesignThumb :design="design" />
          <span class="mt-1.5 block px-0.5 text-sm font-semibold">{{ design.name }}</span>
          <span class="block px-0.5 text-[0.8125rem] leading-snug text-plum-soft">{{
            design.mood
          }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
