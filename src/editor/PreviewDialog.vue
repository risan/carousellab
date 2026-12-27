<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useTemplateRef } from "vue";
import { COLUMNS, heightOf, WIDTH } from "../lib/formats";
import Dialog from "./Dialog.vue";
import Icon from "./Icon.vue";
import SlideCanvas from "./SlideCanvas.vue";
import { doc } from "./state";

const emit = defineEmits<{ close: []; save: [] }>();
const view = ref<"feed" | "profile">(doc.value!.rows ? "profile" : "feed");
const strip = useTemplateRef("strip");
const width = ref(360);
const slide = ref(0);
const ratio = computed(() => heightOf(doc.value!) / WIDTH);

function onScroll(): void {
  slide.value = Math.round(strip.value!.scrollLeft / width.value);
}

function go(by: number): void {
  strip.value!.scrollTo({ left: (slide.value + by) * width.value, behavior: "smooth" });
}

let sizes: ResizeObserver | undefined;
onMounted(() => {
  sizes = new ResizeObserver(async () => {
    const now = strip.value?.clientWidth;

    // It has no width while the profile is shown.
    if (now && now !== width.value) {
      const { value } = slide;
      width.value = now;
      await nextTick();
      // The same slide as before the phone was turned.
      strip.value!.scrollLeft = value * now;
    }
  });
  sizes.observe(strip.value!);
});
onBeforeUnmount(() => sizes?.disconnect());
</script>

<template>
  <Dialog title="How it will look" @close="emit('close')">
    <div v-if="!doc!.rows" class="mb-4 grid grid-cols-2 gap-1 rounded-xl bg-petal p-1">
      <button
        v-for="[id, name] in [
          ['feed', 'Swipe through it'],
          ['profile', 'On your profile'],
        ] as const"
        :key="id"
        type="button"
        class="h-9 rounded-lg text-sm font-semibold"
        :class="view === id && 'bg-white shadow-sm'"
        :aria-pressed="view === id"
        @click="view = id"
      >
        {{ name }}
      </button>
    </div>

    <div v-show="view === 'feed'">
      <div class="relative">
        <div
          ref="strip"
          class="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-lg bg-stage"
          data-testid="swipe"
          tabindex="0"
          aria-label="Slides"
          @scroll.passive="onScroll"
        >
          <SlideCanvas
            v-for="i in doc!.slides"
            :key="i"
            class="snap-start"
            :slide="i - 1"
            :width="width"
            :style="{ width: `${width}px`, height: `${Math.round(width * ratio)}px` }"
          />
        </div>
        <button
          v-if="slide > 0"
          type="button"
          class="absolute top-1/2 left-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow"
          aria-label="Previous slide"
          @click="go(-1)"
        >
          <Icon name="left" />
        </button>
        <button
          v-if="slide < doc!.slides - 1"
          type="button"
          class="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 shadow"
          aria-label="Next slide"
          @click="go(1)"
        >
          <Icon name="right" />
        </button>
      </div>
      <div class="flex h-9 items-center justify-center gap-1.5" aria-hidden="true">
        <span
          v-for="i in doc!.slides"
          :key="i"
          class="size-1.5 rounded-full"
          :class="i - 1 === slide ? 'bg-tomato' : 'bg-line'"
        />
      </div>
    </div>

    <div v-if="doc!.rows" class="mb-4">
      <div class="grid grid-cols-3 gap-0.5 overflow-hidden rounded-lg" data-testid="profile">
        <div v-for="i in COLUMNS" :key="i" class="relative">
          <SlideCanvas :slide="i - 1" :width="200" class="h-auto w-full" />
          <span
            v-for="cut in doc!.rows - 1"
            :key="cut"
            class="absolute inset-x-0 h-0.5 -translate-y-1/2 bg-white"
            :style="{ top: `${(cut / doc!.rows) * 100}%` }"
          />
        </div>
        <!-- The posts that are there already. -->
        <div v-for="i in COLUMNS" :key="`old-${i}`" class="aspect-3/2 bg-[#e6dcdf]" />
      </div>
      <p class="mt-3 text-sm text-plum-soft">
        Your profile, with {{ COLUMNS * doc!.rows }} new posts above the older ones.
      </p>
    </div>
    <div v-else-if="view === 'profile'" class="mb-4">
      <!-- The profile shows only the middle of the first slide, in the shape 3:4. -->
      <div class="grid grid-cols-3 gap-0.5 overflow-hidden rounded-lg">
        <div
          v-for="i in 9"
          :key="i"
          class="grid aspect-3/4 place-items-center overflow-hidden"
          :class="['bg-[#e6dcdf]', 'bg-[#d9ccd0]', 'bg-[#efe8ea]'][(i * 5) % 3]"
        >
          <SlideCanvas v-if="i === 1" :slide="0" :width="300" class="h-full w-full object-cover" />
        </div>
      </div>
      <p class="mt-3 text-sm text-plum-soft">Your profile shows the middle of the first slide.</p>
    </div>

    <button type="button" class="btn btn-main w-full" @click="emit('save')">
      <Icon name="save" />
      Save the {{ doc!.rows ? "posts" : "slides" }}
    </button>
  </Dialog>
</template>
