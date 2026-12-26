<template>
  <!-- The letters open up like a folded sheet. -->
  <span
    class="font-wide text-[1.35rem] leading-none font-extrabold tracking-normal"
    aria-label="Longfold"
  >
    <span
      v-for="([letter, width], i) in [
        ['l', 100],
        ['o', 150],
        ['n', 135],
        ['g', 120],
        ['f', 105],
        ['o', 95],
        ['l', 85],
        ['d', 75],
      ]"
      :key="i"
      aria-hidden="true"
      :style="{ fontStretch: `${width}%` }"
      >{{ letter }}</span
    >
  </span>
</template>
