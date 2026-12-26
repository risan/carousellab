<script setup lang="ts">
import { computed } from "vue";
import { BACKDROPS } from "../lib/backdrops";
import { palettesFrom } from "../lib/color";
import { PALETTES } from "../lib/palettes";
import type { BackdropKind, Palette, Role } from "../lib/types";
import BackdropThumb from "./BackdropThumb.vue";
import { commit, doc, photos, setPalette } from "./state";

const fromPhotos = computed(() =>
  palettesFrom(doc.value!.photos.flatMap((id) => photos.get(id)?.meta.colors.slice(0, 3) ?? [])),
);
const handPicked = Object.values(PALETTES).map(({ name, colors }) => ({ name, palette: colors }));
const groups = computed(() => [
  { title: "From your photos", palettes: fromPhotos.value },
  { title: "Hand-picked", palettes: handPicked },
]);
const ROLES: [Role, string][] = [
  ["paper", "Background"],
  ["soft", "Soft"],
  ["accent", "Accent"],
  ["ink", "Text"],
];
const isSame = (a: Palette, b: Palette) => ROLES.every(([role]) => a[role] === b[role]);

function chooseBackdrop(kind: BackdropKind): void {
  doc.value!.backdrop = kind;
  commit(false);
}
</script>

<template>
  <div class="grid gap-6">
    <div v-for="group in groups" :key="group.title" class="grid gap-2.5">
      <h2 class="heading">{{ group.title }}</h2>
      <div class="grid grid-cols-3 gap-2.5">
        <button
          v-for="{ name, palette } in group.palettes"
          :key="name"
          type="button"
          class="choice text-left"
          :aria-pressed="isSame(palette, doc!.palette)"
          @click="setPalette(palette)"
        >
          <span
            class="flex h-14 items-end gap-1 rounded-[0.6rem] border border-black/8 p-2"
            :style="{ background: palette.paper }"
          >
            <span class="mr-auto text-lg leading-none font-bold" :style="{ color: palette.ink }"
              >Aa</span
            >
            <span class="size-4 rounded-full" :style="{ background: palette.accent }" />
            <span class="size-4 rounded-full" :style="{ background: palette.soft }" />
          </span>
          <span class="mt-1 block px-0.5 text-[0.8125rem]">{{ name }}</span>
        </button>
      </div>
    </div>

    <div class="grid gap-2.5">
      <h2 class="heading">Your own</h2>
      <div class="grid grid-cols-4 gap-2.5">
        <label v-for="[role, name] in ROLES" :key="role" class="grid gap-1 text-[0.8125rem]">
          <span
            class="relative block h-11 rounded-[0.6rem] border border-black/10 focus-within:outline-2 focus-within:outline-plum"
            :style="{ background: doc!.palette[role] }"
          >
            <input
              v-model="doc!.palette[role]"
              type="color"
              class="absolute inset-0 size-full opacity-0"
              @change="commit(false)"
            />
          </span>
          {{ name }}
        </label>
      </div>
    </div>

    <div class="grid gap-2.5">
      <h2 class="heading">Background</h2>
      <div class="grid grid-cols-3 gap-2.5">
        <button
          v-for="(name, kind) in BACKDROPS"
          :key="kind"
          type="button"
          class="choice text-left"
          :aria-pressed="doc!.backdrop === kind"
          @click="chooseBackdrop(kind as BackdropKind)"
        >
          <BackdropThumb :kind="kind as BackdropKind" />
          <span class="mt-1 block px-0.5 text-[0.8125rem]">{{ name }}</span>
        </button>
      </div>
    </div>
  </div>
</template>
