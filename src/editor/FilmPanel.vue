<script setup lang="ts">
import { computed, ref, shallowRef } from "vue";
import { FAVORITES } from "../lib/films";
import FilmThumb from "./FilmThumb.vue";
import Slider from "./Slider.vue";
import { commit, darkroom, doc } from "./state";
import Thumb from "./Thumb.vue";

const all = shallowRef<{ id: string; name: string }[]>([]);
const isOpen = ref(false);
const shown = computed(() =>
  isOpen.value ? all.value.map((film) => ({ ...film, mood: "" })) : FAVORITES,
);
const first = computed(() => doc.value!.photos[0]);

function choose(id: string): void {
  const value = doc.value!;
  value.film.id = id;
  value.ownFilm = true;
  commit(false);
}

async function toggle(): Promise<void> {
  if (all.value.length === 0) {
    const { FILMS } = await import("@risan/filmlab");
    all.value = FILMS.map(({ id, name }) => ({ id, name }));
  }

  isOpen.value = !isOpen.value;
}
</script>

<template>
  <div class="grid gap-5">
    <p class="text-sm text-plum-soft">
      One film for all photos makes them look like one set. The looks simulate real film stock.
    </p>
    <p v-if="darkroom.progress.failed" class="rounded-xl bg-petal p-3 text-sm" role="alert">
      This browser could not develop the photos. Film looks need WebGL 2. Everything else works.
    </p>

    <div v-if="doc!.film.id" class="grid gap-1">
      <Slider v-model="doc!.film.strength" label="Strength" :min="0" :max="100" />
      <Slider v-model="doc!.film.grain" label="Grain" :min="0" :max="200" />
    </div>

    <p v-if="!first" class="rounded-xl bg-petal p-3 text-sm">Add photos to choose a film.</p>
    <div v-else class="grid grid-cols-3 items-start gap-x-2.5 gap-y-3">
      <button
        type="button"
        class="choice text-left"
        :aria-pressed="!doc!.film.id"
        @click="choose('')"
      >
        <Thumb :photo="first" class="aspect-square w-full rounded-[0.6rem]" />
        <span class="mt-1 block px-0.5 text-[0.8125rem] font-semibold">No film</span>
      </button>
      <button
        v-for="film in shown"
        :key="film.id"
        type="button"
        class="choice text-left"
        :aria-pressed="doc!.film.id === film.id"
        :data-film="film.id"
        @click="choose(film.id)"
      >
        <FilmThumb :photo="first" :film="film.id" />
        <span class="mt-1 block px-0.5 text-[0.8125rem] leading-tight font-semibold">{{
          film.name
        }}</span>
        <span class="block px-0.5 text-[0.8125rem] leading-tight text-plum-soft">{{
          film.mood
        }}</span>
      </button>
    </div>

    <button type="button" class="btn btn-soft" @click="toggle">
      {{ isOpen ? "Show the short list" : "Show all films and cameras" }}
    </button>
    <p class="text-sm text-plum-soft">
      Developed on your device by
      <a class="underline" href="https://filmlab.risanb.com" target="_blank" rel="noopener"
        >Film Lab</a
      >. Film names are trademarks of their owners.
    </p>
  </div>
</template>
