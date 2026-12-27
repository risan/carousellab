<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
} from "vue";
import { TILE, WIDTH, heightOf } from "../lib/formats";
import { cssFont } from "../lib/fonts";
import { innerRect } from "../lib/frames";
import { boundsOf, boxOf, layerAt, type Rect } from "../lib/geometry";
import { colorOf } from "../lib/render";
import { layoutText } from "../lib/text";
import type { Layer, PhotoLayer } from "../lib/types";
import Icon from "./Icon.vue";
import ObjectBar from "./ObjectBar.vue";
import SlideCanvas from "./SlideCanvas.vue";
import {
  addSlide,
  commit,
  changeBit,
  doc,
  middleSlide,
  photos,
  removeSlide,
  selected,
  selectedId,
  setTitle,
  version,
} from "./state";

const emit = defineEmits<{ editText: [] }>();
/** While this is on, dragging moves the photo inside of its frame. */
const adjusting = defineModel<boolean>("adjusting", { required: true });

const root = useTemplateRef("root");
const bar = useTemplateRef("bar");
const scroller = useTemplateRef("scroller");
const board = useTemplateRef("board");
const writer = useTemplateRef("writer");
const area = ref({ w: 800, h: 600 });
const writing = ref(false);
/** Something is being moved, resized or turned right now. */
const isBusy = ref(false);
const guides = shallowRef<{ x?: number; y?: number }>({});

const height = computed(() => heightOf(doc.value!));
/** A whole number of pixels, because parts of a pixel would show as thin lines between the slides. */
const slideWidth = computed(() => {
  const { rows, slides } = doc.value!;
  const byHeight = ((area.value.h - (rows ? 64 : 84)) * WIDTH) / height.value;

  // A grid is one picture, so all of it is on the screen.
  return rows
    ? Math.max(20, Math.floor(Math.min(byHeight, (area.value.w - 40) / slides)))
    : Math.max(80, Math.floor(Math.min(byHeight, area.value.w * 0.88)));
});
const scale = computed(() => slideWidth.value / WIDTH);
/** So much space next to the slides that also the first and the last one can be in the middle. */
const side = computed(() => Math.max(20, Math.floor((area.value.w - slideWidth.value) / 2)));

const box = computed<Rect | undefined>(() => {
  // The size of a text also depends on its font, which can arrive later.
  void version.value;

  return selected.value && boxOf(selected.value);
});
const boxStyle = computed(() => {
  const { x, y, w, h } = box.value!;

  return {
    left: `${x * scale.value}px`,
    top: `${y * scale.value}px`,
    width: `${w * scale.value}px`,
    height: `${h * scale.value}px`,
    transform: `rotate(${selected.value!.rot}deg)`,
  };
});

/** Tilted text keeps the same handles as photos, but its height comes from its words. */
const HANDLES = [
  { id: "nw", x: -1, y: -1, cursor: "nwse-resize" },
  { id: "ne", x: 1, y: -1, cursor: "nesw-resize" },
  { id: "se", x: 1, y: 1, cursor: "nwse-resize" },
  { id: "sw", x: -1, y: 1, cursor: "nesw-resize" },
  { id: "n", x: 0, y: -1, cursor: "ns-resize" },
  { id: "e", x: 1, y: 0, cursor: "ew-resize" },
  { id: "s", x: 0, y: 1, cursor: "ns-resize" },
  { id: "w", x: -1, y: 0, cursor: "ew-resize" },
];
type Handle = (typeof HANDLES)[number];
const handles = computed(() =>
  selected.value?.type === "text" ? HANDLES.filter(({ y, x }) => x !== 0 || y === 0) : HANDLES,
);

/** How far the handles stand away from the box. They would cover a small one, and it could not be moved any more. */
const away = computed(() => {
  const outside = (size: number) => Math.min(14, Math.max(0, 28 - (size * scale.value) / 2));

  return { x: outside(box.value!.w), y: outside(box.value!.h) };
});

function toBoard(event: { clientX: number; clientY: number }): { x: number; y: number } {
  const rect = board.value!.getBoundingClientRect();

  return {
    x: (event.clientX - rect.left) / scale.value,
    y: (event.clientY - rect.top) / scale.value,
  };
}

/** What is under the pointer. Locked layers let it through. */
function hitAt(event: { clientX: number; clientY: number }): Layer | undefined {
  const { x, y } = toBoard(event);

  return layerAt(
    doc.value!.layers.filter(({ locked }) => !locked),
    x,
    y,
  );
}

/** Puts the upper left corner of the box of a layer here. */
function place(layer: Layer, rect: Rect): void {
  layer.x = rect.x;
  layer.w = rect.w;

  if (layer.type === "text") {
    layer.y = layer.anchor === "bottom" ? rect.y + rect.h : rect.y;
  } else {
    layer.y = rect.y;
    layer.h = rect.h;
  }
}

/* Snapping */

interface Lines {
  x: number[];
  y: number[];
}

function snapLines(layer: Layer): Lines {
  const lines: Lines = { x: [], y: [0, height.value / 2, height.value, 72, height.value - 72] };

  for (let slide = 0; slide <= doc.value!.slides; slide++) {
    lines.x.push(slide * WIDTH, slide * WIDTH + WIDTH / 2, slide * WIDTH + 72, slide * WIDTH - 72);
  }

  for (let row = 1; row < (doc.value!.rows ?? 1); row++) {
    lines.y.push(row * TILE);
  }

  for (const other of doc.value!.layers) {
    const { x, y, w, h } = boundsOf(other);

    if (other.id !== layer.id && Math.abs(x - layer.x) < 2 * WIDTH && w < 3 * WIDTH) {
      lines.x.push(x, x + w / 2, x + w);
      lines.y.push(y, y + h / 2, y + h);
    }
  }

  return lines;
}

/** How far to move so that an edge or the middle lies on the closest line. */
function snap(points: number[], lines: number[]): { by: number; line?: number } {
  let best: { by: number; line?: number } = { by: 0 };
  let bestDistance = 7 / scale.value;

  for (const point of points) {
    for (const line of lines) {
      const distance = Math.abs(line - point);

      if (distance < bestDistance) {
        best = { by: line - point, line };
        bestDistance = distance;
      }
    }
  }

  return best;
}

/* Dragging */

/** Runs until the pointer goes up. Every other pointer that comes down is ignored. */
function follow(event: PointerEvent, move: (event: PointerEvent) => void): void {
  event.preventDefault();
  const stop = (last: PointerEvent) => {
    if (last.pointerId !== event.pointerId) {
      return;
    }

    window.removeEventListener("pointermove", onMove);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    guides.value = {};
    isBusy.value = false;
    commit();
  };
  const onMove = (next: PointerEvent) => {
    if (next.pointerId === event.pointerId) {
      move(next);
    }
  };
  window.addEventListener("pointermove", onMove);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}

function startMove(event: PointerEvent, layer: Layer): void {
  const start = toBoard(event);
  let before = start;
  const from = { x: layer.x, y: layer.y };
  const lines = snapLines(layer);
  const tape = tapeOn(layer).map((mark) => ({ mark, x: mark.x - layer.x, y: mark.y - layer.y }));
  let moved = false;

  follow(event, (next) => {
    if (isPinching) {
      return;
    }

    const now = toBoard(next);

    // A click is never perfectly still, and must not move anything.
    if (!moved && Math.hypot(now.x - start.x, now.y - start.y) * scale.value < 4) {
      return;
    }

    moved = true;
    isBusy.value = true;

    if (adjusting.value && layer.type === "photo") {
      pan(layer, now.x - before.x, now.y - before.y);
      before = now;

      return;
    }

    layer.x = from.x + now.x - start.x;
    layer.y = from.y + now.y - start.y;

    if (!next.altKey) {
      const { x, y, w, h } = boundsOf(layer);
      const across = snap([x, x + w / 2, x + w], lines.x);
      const down = snap([y, y + h / 2, y + h], lines.y);
      layer.x += across.by;
      layer.y += down.by;
      guides.value = { x: across.line, y: down.line };
    }

    for (const { mark, x, y } of tape) {
      mark.x = layer.x + x;
      mark.y = layer.y + y;
    }
  });
}

/** Tape holds a photo, so it moves with it. */
function tapeOn(layer: Layer): Layer[] {
  const { layers } = doc.value!;

  return layers.slice(layers.indexOf(layer) + 1).filter((mark) => {
    const { x, y, w, h } = boxOf(mark);

    return (
      layer.type === "photo" &&
      mark.type === "mark" &&
      mark.mark === "tape" &&
      !mark.locked &&
      // Only when this photo is the highest one below the tape.
      layerAt(
        layers.filter((other) => other.type === "photo"),
        x + w / 2,
        y + h * 0.9,
      )?.id === layer.id
    );
  });
}

/** Moves the photo inside of its frame. */
function pan(layer: PhotoLayer, dx: number, dy: number): void {
  const meta = layer.photo && photos.get(layer.photo)?.meta;

  if (!meta) {
    return;
  }

  const angle = (-layer.rot * Math.PI) / 180;
  const inner = innerRect(layer.frame, layer.w, layer.h);
  const cover = Math.max(inner.w / meta.w, inner.h / meta.h) * layer.zoom;
  const free = { x: meta.w * cover - inner.w, y: meta.h * cover - inner.h };
  const by = {
    x: dx * Math.cos(angle) - dy * Math.sin(angle),
    y: dx * Math.sin(angle) + dy * Math.cos(angle),
  };
  const limit = (value: number) => Math.min(1, Math.max(0, value));

  if (free.x > 1) {
    layer.fx = limit(layer.fx - by.x / free.x);
  }

  if (free.y > 1) {
    layer.fy = limit(layer.fy - by.y / free.y);
  }
}

function startResize(event: PointerEvent, handle: Handle): void {
  const layer = selected.value!;
  const from = boxOf(layer);
  const size = layer.type === "text" ? layoutText(layer).size : 0;
  const angle = (layer.rot * Math.PI) / 180;
  const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
  const middle = { x: from.x + from.w / 2, y: from.y + from.h / 2 };
  // The opposite corner or edge stays where it is.
  const fixed = {
    x: middle.x - (handle.x * from.w * cos - handle.y * from.h * sin) / 2,
    y: middle.y - (handle.x * from.w * sin + handle.y * from.h * cos) / 2,
  };
  const lines = snapLines(layer);
  // A handle can stand away from its corner, and is not always held in its middle.
  isBusy.value = true;
  const grab = toBoard(event);
  grab.x -= 2 * middle.x - fixed.x;
  grab.y -= 2 * middle.y - fixed.y;

  follow(event, (next) => {
    const point = toBoard(next);
    point.x -= grab.x;
    point.y -= grab.y;

    if (layer.rot === 0 && !next.altKey) {
      const across = handle.x ? snap([point.x], lines.x) : { by: 0 };
      const down = handle.y ? snap([point.y], lines.y) : { by: 0 };
      point.x += across.by;
      point.y += down.by;
      guides.value = { x: across.line, y: down.line };
    }

    const dx = ((point.x - fixed.x) * cos + (point.y - fixed.y) * sin) * handle.x;
    const dy = (-(point.x - fixed.x) * sin + (point.y - fixed.y) * cos) * handle.y;
    let { w, h } = from;

    if (handle.x && handle.y) {
      const factor = Math.max(
        40 / Math.min(from.w, Math.max(from.h, 40)),
        (dx * from.w + dy * from.h) / (from.w ** 2 + from.h ** 2),
      );
      w *= factor;
      h *= factor;
    } else if (handle.x) {
      w = Math.max(40, dx);
    } else {
      h = Math.max(4, dy);
    }

    if (layer.type === "text") {
      if (handle.y) {
        // From here on the size is what the hand gives it, not what fits.
        layer.lines = 0;
        layer.size = size * (w / from.w);
      }

      layer.w = w;
      h = boxOf(layer).h;
    }

    const center = {
      x: fixed.x + (handle.x * w * cos - handle.y * h * sin) / 2,
      y: fixed.y + (handle.x * w * sin + handle.y * h * cos) / 2,
    };
    place(layer, { x: center.x - w / 2, y: center.y - h / 2, w, h });
  });
}

function startTurn(event: PointerEvent): void {
  const layer = selected.value!;
  const { x, y, w, h } = boxOf(layer);
  const angleOf = (at: PointerEvent) => {
    const point = toBoard(at);

    return (Math.atan2(point.y - y - h / 2, point.x - x - w / 2) * 180) / Math.PI;
  };
  const start = angleOf(event) - layer.rot;
  isBusy.value = true;

  follow(event, (next) => {
    const angle = ((angleOf(next) - start + 540) % 360) - 180;
    const straight = Math.round(angle / 45) * 45;
    layer.rot = Math.abs(angle - straight) < 2.5 ? straight : Math.round(angle * 10) / 10;
  });
}

/* Touch: one finger moves the selected layer, two fingers resize and turn it. Elsewhere a finger scrolls. */

const fingers = new Map<number, PointerEvent>();
/** From the second finger until all are up, so the layer does not jump when one of them leaves first. */
let isPinching = false;

function onBoxDown(event: PointerEvent): void {
  if (writing.value || event.button !== 0) {
    return;
  }

  const layer = selected.value!;

  if (layer.locked) {
    return;
  }

  if (event.pointerType !== "touch") {
    // Something smaller can lie on top of the selected layer.
    const hit = hitAt(event);

    if (hit && hit.id !== layer.id && !adjusting.value) {
      selectedId.value = hit.id;
      startMove(event, hit);
    } else {
      startMove(event, layer);
    }

    return;
  }

  fingers.set(event.pointerId, event);

  if (fingers.size === 1) {
    startMove(event, layer);
    // The second finger could land on the bar.
    isBusy.value = true;
  } else if (fingers.size === 2) {
    startPinch(layer);
  }

  const track = (next: PointerEvent) => {
    if (fingers.has(next.pointerId)) {
      fingers.set(next.pointerId, next);
    }
  };
  const lift = (last: PointerEvent) => {
    if (last.pointerId === event.pointerId) {
      window.removeEventListener("pointermove", track);
      fingers.delete(event.pointerId);
      isPinching &&= fingers.size > 0;
      window.removeEventListener("pointerup", lift);
      window.removeEventListener("pointercancel", lift);
    }
  };
  window.addEventListener("pointermove", track);
  window.addEventListener("pointerup", lift);
  window.addEventListener("pointercancel", lift);
}

function startPinch(layer: Layer): void {
  isPinching = true;
  isBusy.value = true;
  const [a, b] = [...fingers.values()] as [PointerEvent, PointerEvent];
  const span = (one: PointerEvent, two: PointerEvent) => ({
    length: Math.hypot(two.clientX - one.clientX, two.clientY - one.clientY),
    angle: (Math.atan2(two.clientY - one.clientY, two.clientX - one.clientX) * 180) / Math.PI,
  });
  const start = span(a, b);
  const from = { ...boxOf(layer), rot: layer.rot };
  const size = layer.type === "text" ? layoutText(layer).size : 0;
  const zoom = layer.type === "photo" ? layer.zoom : 1;

  const move = () => {
    const now = [...fingers.values()];

    if (now.length < 2) {
      return;
    }

    const { length, angle } = span(now[0]!, now[1]!);
    const factor = Math.max(0.1, length / start.length);

    if (adjusting.value && layer.type === "photo") {
      layer.zoom = Math.min(4, Math.max(1, zoom * factor));

      return;
    }

    layer.rot = Math.round((from.rot + angle - start.angle) * 10) / 10;

    if (layer.type === "text") {
      layer.lines = 0;
      layer.size = size * factor;
    }

    const [w, h] = [from.w * factor, from.h * factor];
    place(layer, { x: from.x + (from.w - w) / 2, y: from.y + (from.h - h) / 2, w, h });
  };
  const stop = () => {
    isBusy.value = false;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", stop);
    window.removeEventListener("pointercancel", stop);
    commit();
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", stop);
  window.addEventListener("pointercancel", stop);
}

/** Where the buttons go to, while the slides still move there. Without it, quick presses would be lost. */
let aim: number | undefined;
let aimTimer = 0;

/** Safari does not say in a click whether it came from a finger, so the event before it is asked. */
let isTouch = false;

function noteTouch(event: PointerEvent): void {
  isTouch = event.pointerType === "touch";

  // A number that was typed belongs to the layer that is chosen now, not to the next one.
  if (document.activeElement instanceof HTMLInputElement) {
    document.activeElement.blur();
  }
}

function onAnyDown(event: PointerEvent): void {
  aim = undefined;

  // The second finger often lands next to a small layer.
  if (isTouch && fingers.size === 1) {
    event.stopPropagation();
    onBoxDown(event);
  }
}

function onBoardDown(event: PointerEvent): void {
  if (event.pointerType === "touch" || event.button !== 0) {
    return;
  }

  const hit = hitAt(event);
  selectedId.value = hit?.id;

  if (hit) {
    startMove(event, hit);
  }
}

/** With a finger, only a tap selects. A swipe scrolls. */
function onBoardClick(event: MouseEvent): void {
  if (isTouch) {
    selectedId.value = hitAt(event)?.id;
  }
}

async function onDouble(): Promise<void> {
  const layer = selected.value?.locked ? undefined : selected.value;

  if (layer?.type === "photo") {
    adjusting.value = !adjusting.value;
  } else if (layer?.type === "text") {
    // Phones zoom into small text fields, so there the field in the panel is used.
    if (isTouch) {
      emit("editText");

      return;
    }

    writing.value = true;
    await nextTick();
    writer.value?.focus();
    writer.value?.select();
  }
}

function onWrite(event: Event): void {
  const layer = selected.value;
  const { value } = event.target as HTMLTextAreaElement;

  if (layer?.type === "text") {
    if (layer.role === "title") {
      setTitle(value);
    } else {
      layer.text = value;
    }
  }
}

function endWriting(): void {
  writing.value = false;
  commit();
}

function onWheel(event: WheelEvent): void {
  if (adjusting.value && selected.value?.type === "photo") {
    event.preventDefault();
    const layer = selected.value;
    changeBit("zoom", () => {
      layer.zoom = Math.min(4, Math.max(1, layer.zoom * Math.exp(-event.deltaY / 500)));
    });
  } else if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
    // A mouse wheel only turns up and down, but the carousel goes sideways.
    event.preventDefault();
    aim = undefined;
    scroller.value!.scrollLeft += event.deltaY;
  }
}

function goTo(slide: number, behavior: ScrollBehavior = "instant"): void {
  scroller.value?.scrollTo({
    left:
      board.value!.offsetLeft + (slide + 0.5) * slideWidth.value - scroller.value.clientWidth / 2,
    behavior,
  });
}

/** Goes to the next slide, or back. */
function step(by: number): void {
  const { slides, rows } = doc.value!;

  if (rows) {
    return;
  }

  aim = Math.min(slides - 1, Math.max(0, (aim ?? middleSlide.value) + by));
  clearTimeout(aimTimer);
  aimTimer = window.setTimeout(() => (aim = undefined), 700);
  const isCalm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  goTo(aim, isCalm ? "instant" : "smooth");
}

defineExpose({ step });

/** Where the bar with the quick actions is, or nothing while it would be in the way. */
const barPlace = ref<{ left: number; top: number; opensUp: boolean }>();
const isBarShown = computed(() => Boolean(selected.value) && !isBusy.value && !writing.value);

function placeBar(): void {
  const chosen = board.value?.querySelector("[data-testid=selection]")?.getBoundingClientRect();

  if (!isBarShown.value || !chosen || !bar.value) {
    return;
  }

  const stage = root.value!.getBoundingClientRect();
  const { offsetWidth: w, offsetHeight: h } = bar.value.$el as HTMLElement;
  const [top, bottom] = [chosen.top - stage.top, chosen.bottom - stage.top];
  const middle = (chosen.left + chosen.right) / 2 - stage.left;
  // The handles stand a little outside of the box, and the one for turning is below it.
  const above = top - h - 12 - away.value.y;
  const below = bottom + 52 + away.value.y;
  const lowest = stage.height - h - 8;
  const isGone = chosen.right < stage.left || chosen.left > stage.right;
  let place = { left: middle - w / 2, top: above };

  if (above < 8 && below <= lowest) {
    place.top = below;
  } else if (above < 8) {
    // No room next to a large layer, so it goes to the edge of the stage where it covers less of it.
    const isLow = bottom - lowest < 8 + h - top;
    // To the right of the handle for turning, when the stage is wide enough.
    place = { left: isLow ? middle + 28 : place.left, top: isLow ? lowest : 8 };
  }

  barPlace.value = isGone
    ? undefined
    : {
        left: Math.max(8, Math.min(stage.width - w - 8, place.left)),
        top: place.top,
        // Away from the layer, so people see the new colour on it. The choices are about 110 high.
        opensUp: place.top >= 118,
      };
}

function onScroll(): void {
  if (!scroller.value || !doc.value) {
    return;
  }

  placeBar();
  const { scrollLeft, clientWidth } = scroller.value;
  const middle = scrollLeft + clientWidth / 2 - board.value!.offsetLeft;
  middleSlide.value = Math.min(
    doc.value!.slides - 1,
    Math.max(0, Math.floor(middle / slideWidth.value)),
  );
}

watch(selectedId, () => {
  adjusting.value = false;
  writing.value = false;
});
watch(
  () => doc.value?.id,
  () => scroller.value?.scrollTo({ left: 0 }),
);
// The same slide stays in the middle when the window or the slides get another size.
watch([slideWidth, area], () =>
  nextTick(() => {
    if (doc.value && !doc.value.rows) {
      goTo(middleSlide.value);
    }

    onScroll();
  }),
);
watch(
  () => doc.value?.slides,
  () => nextTick(onScroll),
);
watch(
  [box, isBarShown, adjusting, () => selected.value?.rot, () => selected.value?.locked],
  placeBar,
  {
    flush: "post",
  },
);

let sizes: ResizeObserver | undefined;
onMounted(() => {
  sizes = new ResizeObserver(([entry]) => {
    const { width: w, height: h } = entry!.contentRect;
    // The slides change the scrollbars, and Safari does not allow that before the next picture.
    requestAnimationFrame(() => (area.value = { w, h }));
  });
  sizes.observe(scroller.value!);
  scroller.value!.addEventListener("wheel", onWheel, { passive: false });
});
onBeforeUnmount(() => {
  sizes?.disconnect();
  clearTimeout(aimTimer);
});
</script>

<template>
  <div ref="root" class="relative overflow-hidden bg-stage" @pointerdown.capture="noteTouch">
    <div
      ref="scroller"
      class="relative flex size-full overflow-auto"
      data-testid="stage"
      @scroll.passive="onScroll"
      @pointerdown.capture="onAnyDown"
      @pointerdown.self="selectedId = undefined"
    >
      <div
        class="m-auto"
        :style="{ paddingInline: doc!.rows ? '1.25rem' : `${side}px` }"
        @pointerdown.self="selectedId = undefined"
      >
        <div
          ref="board"
          class="relative mx-auto flex touch-pan-x shadow-[0_18px_50px_-18px_rgb(58_10_24/0.35)] select-none"
          :style="{ width: `${slideWidth * doc!.slides}px`, height: `${height * scale}px` }"
          @pointerdown="onBoardDown"
          @click="onBoardClick"
          @dblclick="onDouble"
        >
          <SlideCanvas
            v-for="slide in doc!.slides"
            :key="slide"
            :slide="slide - 1"
            :width="slideWidth"
            :style="{ width: `${slideWidth}px`, height: `${height * scale}px` }"
          />

          <!-- Where Instagram cuts. White and black dashes show on every colour. -->
          <div
            v-for="fold in doc!.slides - 1"
            :key="`fold-${fold}`"
            class="pointer-events-none absolute inset-y-0 w-px bg-[repeating-linear-gradient(#fff_0_5px,#0006_5px_10px)] opacity-70"
            :style="{ left: `${fold * slideWidth}px` }"
          />
          <div
            v-for="cut in (doc!.rows ?? 1) - 1"
            :key="`cut-${cut}`"
            class="pointer-events-none absolute inset-x-0 h-px bg-[repeating-linear-gradient(90deg,#fff_0_5px,#0006_5px_10px)] opacity-70"
            :style="{ top: `${cut * TILE * scale}px` }"
          />
          <div
            v-if="guides.x !== undefined"
            class="pointer-events-none absolute inset-y-0 w-px bg-tomato"
            :style="{ left: `${guides.x * scale}px` }"
          />
          <div
            v-if="guides.y !== undefined"
            class="pointer-events-none absolute inset-x-0 h-px bg-tomato"
            :style="{ top: `${guides.y * scale}px` }"
          />

          <div
            v-if="selected && box"
            class="absolute touch-none ring-2 ring-tomato"
            :class="[adjusting ? 'cursor-grab ring-4' : !selected.locked && 'cursor-move']"
            data-testid="selection"
            :style="boxStyle"
            @pointerdown.stop="onBoxDown"
            @click.stop
            @dblclick.stop="onDouble"
          >
            <textarea
              v-if="writing && selected.type === 'text'"
              ref="writer"
              class="absolute inset-0 size-full resize-none overflow-hidden bg-transparent text-transparent outline-none"
              aria-label="Text"
              :value="selected.text"
              :style="{
                font: cssFont(selected.font, layoutText(selected).size * scale),
                lineHeight: selected.leading,
                letterSpacing: `${selected.tracking}em`,
                textAlign: selected.align,
                textTransform: selected.caps ? 'uppercase' : 'none',
                caretColor: colorOf(selected.color, doc!.palette),
              }"
              @input="onWrite"
              @blur="endWriting"
              @keydown.stop
              @keydown.esc="endWriting"
              @pointerdown.stop
            />
            <template v-if="!adjusting && !writing && !selected.locked">
              <span
                v-for="handle in handles"
                :key="handle.id"
                class="absolute grid size-7 -translate-1/2 place-items-center"
                :data-handle="handle.id"
                :style="{
                  left: `calc(${(handle.x + 1) * 50}% + ${handle.x * away.x}px)`,
                  top: `calc(${(handle.y + 1) * 50}% + ${handle.y * away.y}px)`,
                  cursor: handle.cursor,
                }"
                @pointerdown.stop="startResize($event, handle)"
              >
                <span
                  class="rounded-full border-2 border-tomato bg-white"
                  :class="handle.x && handle.y ? 'size-3.5' : handle.x ? 'h-4 w-2' : 'h-2 w-4'"
                />
              </span>
              <span
                class="absolute left-1/2 grid size-8 -translate-x-1/2 cursor-grab place-items-center rounded-full bg-white text-plum shadow-md"
                data-handle="turn"
                :style="{ bottom: `${-44 - away.y}px` }"
                title="Turn"
                @pointerdown.stop="startTurn"
              >
                <Icon name="turn" class="size-4" />
              </span>
            </template>
          </div>
        </div>

        <p
          v-if="doc!.rows"
          class="grid h-11 place-items-end justify-center text-sm text-plum-soft short:invisible short:w-0"
        >
          {{ doc!.slides * doc!.rows }} posts. The lines show where they are cut.
        </p>
        <div v-else class="flex h-11 items-end" :style="{ width: `${slideWidth * doc!.slides}px` }">
          <div
            v-for="slide in doc!.slides"
            :key="slide"
            class="flex items-center justify-center gap-1 text-sm text-plum-soft"
            :style="{ width: `${slideWidth}px` }"
          >
            <span
              class="tabular-nums"
              :class="slide - 1 === middleSlide && 'font-bold text-plum'"
              >{{ slide }}</span
            >
            <button
              type="button"
              class="rounded-lg p-2 hover:bg-white hover:text-plum"
              :aria-label="`Add an empty slide after slide ${slide}`"
              title="Add an empty slide"
              @click="addSlide(slide - 1)"
            >
              <Icon name="add" class="size-4" />
            </button>
            <button
              v-if="doc!.slides > 1"
              type="button"
              class="rounded-lg p-2 hover:bg-white hover:text-plum"
              :aria-label="`Delete slide ${slide}`"
              title="Delete this slide"
              @click="removeSlide(slide - 1)"
            >
              <Icon name="trash" class="size-4" />
            </button>
          </div>
        </div>
      </div>
    </div>

    <template v-if="!doc!.rows && doc!.slides > 1">
      <button
        type="button"
        class="absolute top-1/2 left-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white shadow-md transition-opacity hover:bg-petal disabled:pointer-events-none disabled:opacity-0 side:left-4 side:size-11"
        aria-label="Previous slide"
        title="Previous slide"
        :disabled="middleSlide === 0"
        @click="step(-1)"
      >
        <Icon name="left" />
      </button>
      <button
        type="button"
        class="absolute top-1/2 right-2 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-white shadow-md transition-opacity hover:bg-petal disabled:pointer-events-none disabled:opacity-0 side:right-4 side:size-11"
        aria-label="Next slide"
        title="Next slide"
        :disabled="middleSlide === doc!.slides - 1"
        @click="step(1)"
      >
        <Icon name="right" />
      </button>
    </template>

    <ObjectBar
      v-if="selected && isBarShown"
      ref="bar"
      v-model:adjusting="adjusting"
      class="absolute max-w-[calc(100%-1rem)]"
      :class="!barPlace && 'invisible'"
      :layer="selected"
      :opens-up="barPlace?.opensUp ?? false"
      :style="{
        left: `${barPlace?.left ?? 0}px`,
        top: `${barPlace?.top ?? 0}px`,
      }"
      @edit-text="onDouble"
    />
  </div>
</template>
