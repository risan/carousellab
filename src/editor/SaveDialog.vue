<script setup lang="ts">
import { computed, onBeforeUnmount, ref, shallowRef, watch } from "vue";
import { download, exportSlides, nameFiles, zipFiles, type ExportOptions } from "../lib/export";
import { loadFonts } from "../lib/fonts";
import { WIDTH, heightOf } from "../lib/formats";
import type { Doc } from "../lib/types";
import Dialog from "./Dialog.vue";
import Icon from "./Icon.vue";
import { doc, importing, photos } from "./state";

const emit = defineEmits<{ close: [] }>();
const options = ref<ExportOptions>({ type: "jpeg", scale: 1 });
const done = ref<number>();
const problem = ref("");
/** The last try failed while photos were developed on film. Without film it can still work. */
const canSkipFilm = ref(false);
const isPacking = ref(false);
const files = shallowRef<File[]>([]);
/** For each slide: the address of the file, and that of a small picture of it. */
const links = shallowRef<{ file: string; preview: string }[]>([]);
let work: AbortController | undefined;
const size = computed(() => {
  const { scale } = options.value;

  return `${WIDTH * scale} × ${heightOf(doc.value!) * scale}`;
});
/** Phones share right into Instagram. Computers get one file with all slides. */
const canShare = computed(
  () => matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: files.value }),
);

function forget(): void {
  work?.abort();
  work = undefined;

  for (const { file, preview } of links.value) {
    URL.revokeObjectURL(file);
    URL.revokeObjectURL(preview);
  }

  links.value = [];
  files.value = [];
}

async function make(withFilm = true): Promise<void> {
  forget();
  const mine = new AbortController();
  work = mine;
  problem.value = "";
  canSkipFilm.value = false;
  done.value = 0;
  // Copies, so nothing changes while the slides are drawn.
  const value = JSON.parse(JSON.stringify(doc.value)) as Doc;
  const own = new Map(photos);

  if (!withFilm) {
    value.film.id = "";

    for (const layer of value.layers) {
      if (layer.type === "photo") {
        delete layer.film;
      }
    }
  }

  try {
    await loadFonts(value.layers.filter((layer) => layer.type === "text"));
    const slides = await exportSlides(
      value,
      own,
      options.value,
      (count) => (done.value = count),
      mine.signal,
    );
    files.value = nameFiles(
      value.title,
      slides.map(({ blob }) => blob),
    );
    links.value = slides.map(({ preview }, i) => ({
      file: URL.createObjectURL(files.value[i]!),
      preview: URL.createObjectURL(preview),
    }));
  } catch (error) {
    if (mine.signal.aborted) {
      return;
    }

    console.error(error);
    canSkipFilm.value =
      withFilm &&
      (value.film.id !== "" || value.layers.some((layer) => layer.type === "photo" && layer.film));
    problem.value = canSkipFilm.value
      ? "The slides could not be made. Your browser may not be able to develop film."
      : "The slides could not be made. Close other tabs or choose the smaller size, then try again.";
  } finally {
    if (work === mine) {
      done.value = undefined;
    }
  }
}

async function saveAll(): Promise<void> {
  const [first] = files.value;

  if (files.value.length === 1) {
    download(first!, first!.name);

    return;
  }

  isPacking.value = true;
  problem.value = "";
  const { signal } = work!;

  try {
    const zip = await zipFiles(files.value, signal);
    download(zip, `${first!.name.replace(/-\d+\.\w+$/, "")}.zip`);
  } catch (error) {
    if (signal.aborted) {
      return;
    }

    console.error(error);
    problem.value = "The ZIP file could not be made. Tap each slide above to save it.";
  } finally {
    isPacking.value = false;
  }
}

async function share(): Promise<void> {
  try {
    await navigator.share({ files: files.value });
  } catch (error) {
    // Closing the share menu is not a problem.
    if (!(error instanceof DOMException && error.name === "AbortError")) {
      problem.value = "Your phone could not share the slides. Save them instead.";
    }
  }
}

// Other settings need other files.
watch(options, forget, { deep: true });
onBeforeUnmount(forget);
</script>

<template>
  <Dialog title="Save the slides" @close="emit('close')">
    <div class="grid gap-5">
      <fieldset class="grid grid-cols-2 gap-3" :disabled="done !== undefined">
        <label class="grid min-w-0 gap-1.5 text-sm">
          <span class="heading">Size</span>
          <select
            id="save-size"
            v-model="options.scale"
            class="h-11 w-full rounded-xl border border-line bg-white px-3 text-base"
          >
            <option :value="1">For Instagram</option>
            <option :value="2">Double, for print</option>
          </select>
        </label>
        <label class="grid min-w-0 gap-1.5 text-sm">
          <span class="heading">Format</span>
          <select
            id="save-type"
            v-model="options.type"
            class="h-11 w-full rounded-xl border border-line bg-white px-3 text-base"
          >
            <option value="jpeg">JPEG</option>
            <option value="png">PNG</option>
          </select>
        </label>
      </fieldset>
      <p class="text-sm text-plum-soft">
        {{ doc!.slides }} {{ doc!.slides === 1 ? "slide" : "slides" }} of {{ size }} pixels. No
        watermark, and nothing leaves your device.
      </p>

      <div v-if="files.length" class="flex gap-2 overflow-x-auto pb-1" data-testid="saved">
        <a
          v-for="({ file, preview }, i) in links"
          :key="file"
          :href="file"
          :download="files[i]!.name"
          class="shrink-0 text-center text-[0.8125rem] text-plum-soft"
          :title="`Save slide ${i + 1}`"
        >
          <img :src="preview" :alt="`Slide ${i + 1}`" class="mb-1 h-32 rounded-md" />
          {{ i + 1 }}
        </a>
      </div>
      <p v-if="problem" class="rounded-xl bg-petal p-3 text-sm" role="alert">{{ problem }}</p>
      <button
        v-if="canSkipFilm && !importing.total"
        type="button"
        class="btn btn-soft"
        @click="make(false)"
      >
        Make them without film
      </button>

      <div v-if="done !== undefined" class="grid gap-2" role="status">
        <progress class="h-2 w-full accent-tomato" :value="done" :max="doc!.slides" />
        <span class="text-sm"
          >Making slide {{ Math.min(done + 1, doc!.slides) }} of {{ doc!.slides }}…</span
        >
      </div>
      <p v-else-if="importing.total" class="text-sm" role="status">
        Reading photo {{ Math.min(importing.done + 1, importing.total) }} of {{ importing.total }}.
        Then you can make the slides.
      </p>
      <button v-else-if="!files.length" type="button" class="btn btn-main" @click="make()">
        Make the slides
      </button>
      <template v-else>
        <button v-if="canShare" type="button" class="btn btn-main" @click="share">
          <Icon name="share" />
          Share to Instagram or Photos
        </button>
        <button
          type="button"
          class="btn"
          :class="canShare ? 'btn-soft' : 'btn-main'"
          :disabled="isPacking"
          @click="saveAll"
        >
          <Icon name="save" />
          {{ files.length === 1 ? "Save the slide" : "Save all as a ZIP file" }}
        </button>
        <p class="text-sm text-plum-soft">
          In Instagram, choose the slides in the order of their numbers.
          <template v-if="doc!.format !== 'square'"
            >Then tap the frame icon, so that it does not crop them.</template
          >
        </p>
      </template>
    </div>
  </Dialog>
</template>
