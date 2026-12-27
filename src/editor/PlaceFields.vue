<script setup lang="ts">
import { computed } from "vue";
import { WIDTH } from "../lib/formats";
import { boxOf } from "../lib/geometry";
import type { Layer } from "../lib/types";
import Icon from "./Icon.vue";
import NumberField from "./NumberField.vue";
import Slider from "./Slider.vue";
import { alignLayer, commit, doc, refocus, slideOf, version } from "./state";

const props = defineProps<{ layer: Layer }>();
const SIDES = [
  ["left", "toLeft", "To the left edge"],
  ["middle", "toMiddle", "To the middle"],
  ["right", "toRight", "To the right edge"],
  ["top", "toTop", "To the top edge"],
  ["center", "toCenter", "To the middle of the height"],
  ["bottom", "toBottom", "To the bottom edge"],
] as const;

/** People count from the edge of the slide, not of the whole carousel. */
const start = computed(() => (doc.value!.rows ? 0 : slideOf(props.layer) * WIDTH));
/** Some texts are held at their bottom edge, but people count from the top. */
const top = computed(() => {
  // The size of a text also depends on its font, which can arrive later.
  void version.value;

  return boxOf(props.layer).y;
});
const opacity = computed({
  get: () => Math.round((props.layer.opacity ?? 1) * 100),
  set: (value) => {
    props.layer.opacity = value === 100 ? undefined : value / 100;
  },
});

function set(key: "x" | "y" | "w" | "h" | "rot", value: number): void {
  const { layer } = props;

  if (key === "y") {
    layer.y += value - boxOf(layer).y;
  } else if (key !== "h") {
    layer[key] = value;
  } else if (layer.type !== "text") {
    layer.h = value;
  }

  if (layer.type === "photo" && (key === "w" || key === "h")) {
    refocus(layer);
  }

  commit();
}
</script>

<template>
  <details class="group border-t border-line pt-4">
    <summary class="heading flex items-center justify-between">
      Place and size
      <Icon name="down" class="transition-transform group-open:rotate-180" />
    </summary>
    <div class="grid gap-4 pt-3">
      <div class="grid grid-cols-6 gap-1.5">
        <button
          v-for="[side, icon, label] in SIDES"
          :key="side"
          type="button"
          class="choice grid h-10 place-items-center bg-petal"
          :aria-label="label"
          :title="label"
          @click="alignLayer(layer, side)"
        >
          <Icon :name="icon" />
        </button>
      </div>
      <div class="grid grid-cols-3 gap-2.5">
        <NumberField
          label="From left"
          :value="layer.x - start"
          @change="set('x', $event + start)"
        />
        <NumberField label="From top" :value="top" @change="set('y', $event)" />
        <NumberField label="Angle" :value="layer.rot" @change="set('rot', $event % 360)" />
        <NumberField label="Width" :value="layer.w" :min="40" @change="set('w', $event)" />
        <NumberField
          v-if="layer.type !== 'text'"
          label="Height"
          :value="layer.h"
          :min="4"
          @change="set('h', $event)"
        />
      </div>
      <Slider v-model="opacity" label="Opacity" :min="5" :max="100" :shown="`${opacity}%`" />
    </div>
  </details>
</template>
