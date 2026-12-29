<script lang="ts">
const PATHS = {
  design: "M4 5h7v14H4zM15 5h5v6h-5zM15 15h5v4h-5z",
  photos: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.5 9h.01",
  color: "M12 4c4 5 6 7.5 6 10a6 6 0 0 1-12 0c0-2.5 2-5 6-10z",
  film: "M4 5h16v14H4zM8 5v14M16 5v14M4 9.7h4M4 14.3h4M16 9.7h4M16 14.3h4",
  add: "M12 5v14M5 12h14",
  undo: "M8 5 4 9l4 4M4 9h10a5 5 0 0 1 0 10h-3",
  redo: "M16 5l4 4-4 4M20 9H10a5 5 0 0 0 0 10h3",
  shuffle:
    "M4 7h3c5 0 5 10 10 10h3M4 17h3c1.7 0 2.8-1.1 3.7-2.6M13.3 9.6C14.2 8.1 15.3 7 17 7h3M17.5 4.5 20 7l-2.5 2.5M17.5 14.5 20 17l-2.5 2.5",
  play: "M8 5.5v13l10.5-6.5z",
  save: "M12 4v11M7.5 11 12 15.5 16.5 11M5 20h14",
  share: "M12 15V4M7.5 8 12 3.5 16.5 8M6 12v8h12v-8",
  trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13",
  copy: "M9 9h11v11H9zM15 9V4H4v11h5",
  front: "M12 20V9M7.5 12.5 12 8l4.5 4.5M5 4h14",
  back: "M12 4v11M7.5 11.5 12 16l4.5-4.5M5 20h14",
  close: "M6 6l12 12M18 6 6 18",
  left: "M14 6l-6 6 6 6",
  right: "M10 6l6 6-6 6",
  turn: "M19 12a7 7 0 1 1-2.5-5.4M17 3v4h-4",
  move: "M12 4v16M4 12h16M9.5 6.5 12 4l2.5 2.5M9.5 17.5 12 20l2.5-2.5M6.5 9.5 4 12l2.5 2.5M17.5 9.5 20 12l-2.5 2.5",
  check: "M5 12.5 10 17.5 19 7",
  alignLeft: "M4 6h16M4 12h10M4 18h13",
  alignCenter: "M4 6h16M7 12h10M5.5 18h13",
  alignRight: "M4 6h16M10 12h10M7 18h13",
  layers: "M12 4 3.5 8.5 12 13l8.5-4.5zM4 12.3l8 4.2 8-4.2M4 16l8 4.2 8-4.2",
  lock: "M6.5 11h11v8.5h-11zM8.5 11V8a3.5 3.5 0 0 1 7 0v3",
  unlock: "M6.5 11h11v8.5h-11zM8.5 11V8a3.5 3.5 0 0 1 6.8-1.2",
  up: "M6 14l6-6 6 6",
  down: "M6 10l6 6 6-6",
  edit: "M5 19l1-4L16.5 4.5l3 3L9 18zM14 7l3 3",
  swap: "M4 6h12v9H4zM8 18h12V9.5M4 13l3.5-3 3 2.5 2-1.5 3.5 3",
  toLeft: "M4 4v16M8 8h12v8H8z",
  toMiddle: "M12 3v5M12 16v5M5 8h14v8H5z",
  toRight: "M20 4v16M4 8h12v8H4z",
  toTop: "M4 4h16M8 8h8v12H8z",
  toCenter: "M3 12h5M16 12h5M8 5h8v14H8z",
  toBottom: "M4 20h16M8 4h8v12H8z",
  flipH: "M12 4v16M8 7 4 12l4 5zM16 7l4 5-4 5z",
  flipV: "M4 12h16M7 8l5-4 5 4zM7 16l5 4 5-4z",
  camera: "M4 8h4l2-3h4l2 3h4v11H4zM12 16a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  grid: "M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",
} as const;

export type IconName = keyof typeof PATHS;
</script>

<script setup lang="ts">
defineProps<{ name: IconName }>();
</script>

<template>
  <svg
    viewBox="0 0 24 24"
    class="size-5 shrink-0"
    fill="none"
    stroke="currentColor"
    stroke-width="1.8"
    stroke-linecap="round"
    stroke-linejoin="round"
    aria-hidden="true"
  >
    <path :d="PATHS[name]" />
  </svg>
</template>
