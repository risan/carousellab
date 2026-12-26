<script setup lang="ts">
/** Where the letters stand. The two outside of the logo come into sight when it swipes. */
const LETTERS = [-24, 0, 24];
const LETTER = "M16.51 8.04A6 6 0 1 0 16.51 15.96";
</script>

<!--
  The letter C on two slides. public/icon.svg has the same shapes. When the page opens, the slides swipe on by one
  letter. Under the pointer, they do it once more. The letters are also cut out of the colours below them. Otherwise
  a thin dark line shows where a letter ends at the fold.
-->
<template>
  <svg class="block shrink-0" viewBox="0 0 24 24" aria-hidden="true">
    <clipPath id="logo-slides">
      <rect x="1" y="1.5" width="10.5" height="21" rx="2" />
      <rect x="12.5" y="1.5" width="10.5" height="21" rx="2" />
    </clipPath>
    <mask id="logo-cut" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
      <path d="M0 0h24v24H0Z" fill="white" />
      <g class="letters" stroke="black">
        <path v-for="x in LETTERS" :key="x" :transform="`translate(${x})`" :d="LETTER" />
      </g>
    </mask>
    <g clip-path="url(#logo-slides)">
      <g mask="url(#logo-cut)">
        <path class="fill-plum" d="M0 0h12v24H0Z" />
        <path class="fill-tomato" d="M12 0h12v24H12Z" />
      </g>
      <g class="letters stroke-rose">
        <path v-for="x in LETTERS" :key="x" :transform="`translate(${x})`" :d="LETTER" />
      </g>
    </g>
  </svg>
</template>

<style scoped>
.letters {
  fill: none;
  stroke-width: 4.6;
}

@media (prefers-reduced-motion: no-preference) {
  .letters {
    animation: swipe 0.8s 0.25s cubic-bezier(0.65, 0, 0.2, 1) backwards;
    transition: transform 0.6s cubic-bezier(0.65, 0, 0.2, 1);
  }

  @media (hover: hover) {
    .brand:hover .letters {
      transform: translateX(-24px);
    }
  }
}

@keyframes swipe {
  from {
    transform: translateX(24px);
  }
}
</style>
