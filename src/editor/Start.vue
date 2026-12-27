<script setup lang="ts">
import { onBeforeUnmount, ref, shallowRef, watch } from "vue";
import { loadSamples } from "../lib/samples";
import AddPhotos from "./AddPhotos.vue";
import Icon from "./Icon.vue";
import KindPicker from "./KindPicker.vue";
import {
  importing,
  openProject,
  projects,
  removeProject,
  say,
  startBlank,
  startProject,
} from "./state";
import Wordmark from "./Wordmark.vue";

const props = defineProps<{ design?: string; isGrid: boolean }>();
const isGrid = ref(props.isGrid);
const isOver = ref(false);
const isLoading = ref(false);
const asked = ref<string>();
const covers = shallowRef(new Map<string, string>());

const start = (files: File[] | Promise<File[]>) => startProject(files, isGrid.value, props.design);

function drop(event: DragEvent): void {
  isOver.value = false;
  const files = [...(event.dataTransfer?.files ?? [])];

  if (files.length > 0 && importing.total === 0) {
    void start(files);
  }
}

async function trySamples(): Promise<void> {
  isLoading.value = true;

  try {
    await start(loadSamples());
  } catch (error) {
    console.error(error);
    say("The sample photos could not be loaded. Check your connection.");
  } finally {
    isLoading.value = false;
  }
}

function forget(): void {
  for (const url of covers.value.values()) {
    URL.revokeObjectURL(url);
  }
}

watch(
  projects,
  (list) => {
    forget();
    covers.value = new Map(
      list.flatMap(({ id, cover }) =>
        cover ? [[id, URL.createObjectURL(new Blob([cover]))]] : [],
      ),
    );
  },
  { immediate: true },
);
onBeforeUnmount(forget);
</script>

<template>
  <main class="min-h-dvh bg-rose">
    <div class="mx-auto grid max-w-5xl gap-10 px-5 py-6 sm:px-8">
      <a href="/" class="justify-self-start"><Wordmark /></a>

      <div
        class="grid justify-items-center gap-5 rounded-[2rem] border-2 border-dashed px-6 py-16 text-center transition-colors sm:py-24"
        :class="isOver ? 'border-tomato bg-white' : 'border-plum/30 bg-white/45'"
        data-testid="drop"
        @dragover.prevent="isOver = true"
        @dragleave="isOver = false"
        @drop.prevent="drop"
      >
        <template v-if="importing.total">
          <h1 class="text-3xl font-bold" role="status">
            Reading photo {{ Math.min(importing.done + 1, importing.total) }} of
            {{ importing.total }}…
          </h1>
          <progress
            class="h-2 w-64 max-w-full accent-tomato"
            :value="importing.done"
            :max="importing.total"
          />
        </template>
        <template v-else>
          <KindPicker v-model="isGrid" class="w-full max-w-sm" />
          <h1
            class="max-w-xl text-4xl leading-[1.05] font-bold tracking-tight text-balance sm:text-5xl"
          >
            {{ isGrid ? "Choose one photo, or more" : "Choose your photos" }}
          </h1>
          <p class="max-w-md text-lg text-pretty">
            <template v-if="isGrid">
              They become one large picture over the grid of your profile. Each part of it is a
              post.
            </template>
            <template v-else>
              Five to fifteen work best. They get a finished design right away, and you can change
              everything.
            </template>
          </p>
          <AddPhotos class="btn btn-main h-13 px-6 text-lg" @files="start">
            <Icon name="photos" />
            Choose photos
          </AddPhotos>
          <button
            type="button"
            class="btn font-medium underline underline-offset-4"
            :disabled="isLoading"
            @click="trySamples"
          >
            {{ isLoading ? "Loading the sample photos…" : "or try it with sample photos" }}
          </button>
          <button
            type="button"
            class="btn -mt-3 font-medium underline underline-offset-4"
            :disabled="isLoading"
            @click="startBlank(isGrid)"
          >
            or build your own from scratch
          </button>
          <p class="text-sm text-plum/75">Your photos stay on this device. There is no account.</p>
        </template>
      </div>

      <section v-if="projects.length && !importing.total" class="grid gap-4">
        <h2 class="text-xl font-bold">Your projects</h2>
        <ul class="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <li v-for="{ id, doc } in projects" :key="id" class="grid gap-2">
            <button
              type="button"
              class="overflow-hidden rounded-xl bg-white"
              :aria-label="`Open ${doc.title}`"
              @click="openProject(id)"
            >
              <img
                v-if="covers.get(id)"
                :src="covers.get(id)"
                alt=""
                class="h-36 w-full"
                :class="doc.rows ? 'object-contain py-2' : 'object-cover object-left'"
              />
              <span v-else class="block h-36" />
            </button>
            <div class="flex min-h-10 items-center justify-between gap-2">
              <template v-if="asked === id">
                <span class="text-sm font-semibold">Delete it for good?</span>
                <span class="flex gap-1">
                  <button type="button" class="btn btn-main" @click="removeProject(id)">
                    Delete
                  </button>
                  <button type="button" class="btn" @click="asked = undefined">Keep</button>
                </span>
              </template>
              <template v-else>
                <span class="truncate font-semibold">{{ doc.title || "No title" }}</span>
                <button
                  type="button"
                  class="btn px-2.5"
                  :aria-label="`Delete ${doc.title}`"
                  @click="asked = id"
                >
                  <Icon name="trash" />
                </button>
              </template>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>
