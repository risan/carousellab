<script setup lang="ts">
import { useId } from "vue";

const id = useId();
const slidesId = `logo-slides-${id}`;
/** Two panoramic copies side by side so the horizon and sun glide continuously across the seam. */
const PANES = [0, 24];
const HORIZON = "M0 15.8C4 12.6 8.5 13.2 12 15.6C15.5 18 20 17.6 24 15.8V24H0Z";
const RIDGE = "M0 18.8C5 16.5 9.2 17.1 13.5 18.6C17.8 20.1 21 19.6 24 18.8V24H0Z";
</script>

<!--
  Two portrait slides with a sun and horizon flowing continuously across the fold.
  public/icon.svg carries the same geometry. On load and hover, the scene glides one full tile sideways.
-->
<template>
  <svg class="block shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <defs>
      <clipPath :id="slidesId">
        <rect x="1.2" y="2" width="10" height="20" rx="2.2" />
        <rect x="12.8" y="2" width="10" height="20" rx="2.2" />
      </clipPath>
    </defs>
    <g :clip-path="`url(#${slidesId})`">
      <rect x="0" y="0" width="24" height="24" class="fill-plum" />
      <g class="scene">
        <g v-for="offset in PANES" :key="offset" :transform="`translate(${offset})`">
          <circle cx="12" cy="9.4" r="4.1" class="fill-tomato" />
          <path :d="HORIZON" class="fill-rose" />
          <path :d="RIDGE" class="fill-petal/70" />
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
