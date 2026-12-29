<script setup lang="ts">
import { useId } from "vue";

const id = useId();
const slidesId = `logo-slides-${id}`;
/** Two panoramic copies side by side so the sun and horizon glide continuously across the seam. */
const PANES = [0, 24];
const HORIZON = "M0 15.2C4.5 12.8 8.5 13 12 14.6C15.5 16.2 19.5 16.4 24 15.2V24H0Z";
const RIDGE = "M0 17.8C5 16.2 8.8 16.4 12 17.4C15.2 18.4 19 18.6 24 17.8V24H0Z";
</script>

<!--
  Two symmetrical portrait slides with a centered vermilion sun and warm golden-hour horizon flowing across the seam.
  Warm apricot horizon + deep burgundy base stay distinct from both blush and white page backgrounds at any size.
-->
<template>
  <svg class="block shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <clipPath :id="slidesId">
        <rect x="1.4" y="2.6" width="9.8" height="18.8" rx="2.2" />
        <rect x="12.8" y="2.6" width="9.8" height="18.8" rx="2.2" />
      </clipPath>
    </defs>
    <g :clip-path="`url(#${slidesId})`">
      <rect x="0" y="0" width="24" height="24" class="fill-plum" />
      <g class="scene">
        <g v-for="offset in PANES" :key="offset" :transform="`translate(${offset})`">
          <circle cx="12" cy="9.4" r="4.1" class="fill-tomato" />
          <path :d="HORIZON" fill="#f2a26b" />
          <path :d="RIDGE" fill="#5e162b" />
        </g>
      </g>
    </g>
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .scene {
    animation: glide 0.9s 0.2s cubic-bezier(0.65, 0, 0.2, 1) backwards;
    transition: transform 0.7s cubic-bezier(0.65, 0, 0.2, 1);
  }

  @media (hover: hover) {
    .brand:hover .scene {
      transform: translateX(-24px);
    }
  }
}

@keyframes glide {
  from {
    transform: translateX(-10px);
  }
}
</style>
