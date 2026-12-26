import { computed, reactive, ref, shallowReactive, shallowRef, watch } from "vue";
import { Darkroom } from "../lib/darkroom";
import { DESIGNS, designOf, plan, whenOf } from "../lib/designs";
import { toBlob } from "../lib/export";
import { focusOf } from "../lib/focus";
import { loadFonts } from "../lib/fonts";
import { MAX_SLIDES, WIDTH, changeFormat, heightOf } from "../lib/formats";
import { innerRect } from "../lib/frames";
import { boxOf } from "../lib/geometry";
import { MARKS } from "../lib/marks";
import { PALETTES } from "../lib/palettes";
import { readPhoto, type Photo } from "../lib/photos";
import { newId } from "../lib/random";
import { drawPart, type Pictures } from "../lib/render";
import {
  deleteProject,
  listProjects,
  loadPhotos,
  savePhotos,
  saveProject,
  type Project,
} from "../lib/store";
import { forgetLayouts } from "../lib/text";
import type {
  Doc,
  FormatId,
  FrameKind,
  Layer,
  MarkKind,
  Palette,
  PhotoLayer,
  PhotoMeta,
  TextLayer,
} from "../lib/types";

export const doc = ref<Doc>();
/** Photos never change, so Vue does not need to look inside of them. */
export const photos = shallowReactive(new Map<string, Photo>());
export const projects = shallowRef<Project[]>([]);
export const selectedId = ref<string>();
/** Goes up when something has to be drawn again. */
export const version = ref(0);
export const importing = reactive({ done: 0, total: 0 });
export const toast = ref<{ text: string; undo?: boolean }>();

export const selected = computed(() =>
  doc.value?.layers.find((layer) => layer.id === selectedId.value),
);

const redraw = () => version.value++;
export const darkroom = new Darkroom((id) => photos.get(id)?.blob, redraw);

export const pictures: Pictures = {
  get: (photo, film) => darkroom.get(photo, film, doc.value!.film),
  small: (photo, film) => darkroom.get(photo, film, doc.value!.film),
};

let toastTimer = 0;

export function say(text: string, undo = false): void {
  toast.value = { text, undo };
  clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => (toast.value = undefined), 5000);
}

/* History: each entry is the whole document, which is small because photos are stored apart. */

const past = shallowRef<string[]>([]);
const future = shallowRef<string[]>([]);
let current = "";

export const canUndo = computed(() => past.value.length > 0);
export const canRedo = computed(() => future.value.length > 0);

/** Ends one step that can be undone. */
export function commit(byHand = true): void {
  if (!doc.value) {
    return;
  }

  const before = current;

  if (JSON.stringify(doc.value) === before) {
    return;
  }

  doc.value.touched ||= byHand;
  doc.value.updated = Date.now();
  current = JSON.stringify(doc.value);
  past.value = [...past.value.slice(-99), before];
  future.value = [];
}

function travel(from: typeof past, to: typeof past): void {
  const state = from.value.at(-1);

  if (state === undefined) {
    return;
  }

  from.value = from.value.slice(0, -1);
  to.value = [...to.value, current];
  current = state;
  doc.value = JSON.parse(state) as Doc;
  selectedId.value = undefined;
  toast.value = undefined;
}

export const undo = (): void => travel(past, future);
export const redo = (): void => travel(future, past);

/* Drawing and saving follow every change. */

let saving = 0;
let knownFonts = "";

watch(
  doc,
  (value) => {
    redraw();

    if (!value) {
      return;
    }

    const texts = value.layers.filter((layer) => layer.type === "text");
    const key = [...new Set(texts.map(({ font }) => font))].join();

    if (key !== knownFonts) {
      knownFonts = key;
      void loadFonts(texts).then(() => {
        forgetLayouts();
        redraw();
      });
    }

    clearTimeout(saving);
    saving = window.setTimeout(() => void save(), 800);
  },
  { deep: true },
);

async function save(): Promise<void> {
  const value = doc.value;

  if (!value) {
    return;
  }

  // Taken before the first wait, because people go on working.
  const copy = JSON.parse(JSON.stringify(value)) as Doc;
  const canvas = document.createElement("canvas");
  const scale = 0.3;
  const count = Math.min(3, value.slides);
  canvas.width = WIDTH * scale * count;
  canvas.height = heightOf(value) * scale;
  drawPart(canvas.getContext("2d")!, value, pictures, { from: 0, count, scale });

  try {
    await saveProject(copy, await toBlob(canvas, "jpeg", 0.8));
  } catch (error) {
    console.error(error);
    say("Your browser could not save this project. Save the slides before you close the page.");
  }
}

/** Saves right away, for when the page is about to close. */
export function saveNow(): void {
  clearTimeout(saving);
  void save();
}

/* Projects */

export async function refreshProjects(): Promise<void> {
  projects.value = await listProjects().catch(() => []);
}

function openDoc(value: Doc): void {
  doc.value = value;
  current = JSON.stringify(value);
  past.value = [];
  future.value = [];
  selectedId.value = undefined;
}

export async function openProject(id: string): Promise<void> {
  const project = projects.value.find((entry) => entry.id === id);

  if (!project) {
    return;
  }

  const stored = await loadPhotos(id);
  darkroom.clear();
  photos.clear();

  for (const photo of stored) {
    photos.set(photo.meta.id, photo);
  }

  openDoc(project.doc);
}

export async function closeProject(): Promise<void> {
  clearTimeout(saving);
  await save();
  doc.value = undefined;
  selectedId.value = undefined;
  toast.value = undefined;
  photos.clear();
  darkroom.clear();
  await refreshProjects();
}

export async function removeProject(id: string): Promise<void> {
  await deleteProject(id);
  await refreshProjects();
}

async function read(files: File[]): Promise<Photo[]> {
  importing.done = 0;
  importing.total = files.length;
  const added: Photo[] = [];
  let failed = 0;

  // One at a time: some phones run out of memory when they decode many large photos at once.
  for (const file of files) {
    try {
      const photo = await readPhoto(file);
      photos.set(photo.meta.id, photo);
      added.push(photo);
    } catch (error) {
      console.error(error);
      failed++;
    }

    importing.done++;
  }

  importing.total = 0;

  if (failed > 0) {
    say(
      failed === 1
        ? "One file could not be opened as a photo."
        : `${failed} files could not be opened as photos.`,
    );
  }

  return added;
}

const keepPhotos = (project: string, added: Photo[]) =>
  savePhotos(project, added).catch((error: unknown) => {
    console.error(error);
    say(
      "Your browser has no room to keep these photos. Save the slides before you close the page.",
    );
  });

export async function startProject(files: File[], design = DESIGNS[0]!.id): Promise<void> {
  darkroom.clear();
  photos.clear();
  const added = await read(files);

  if (added.length === 0) {
    return;
  }

  const value: Doc = {
    version: 1,
    id: newId(),
    title: "",
    design,
    seed: 1,
    format: "portrait",
    slides: 1,
    palette: PALETTES.sky.colors,
    backdrop: "plain",
    film: { id: "", strength: 100, grain: 60 },
    layers: [],
    photos: added.map(({ meta }) => meta.id),
    ownTitle: false,
    ownFilm: false,
    touched: false,
    updated: Date.now(),
  };
  applyDesign(value, design);
  openDoc(value);
  await keepPhotos(value.id, added);
  // Asks the browser not to throw the project away when the disk gets full.
  void navigator.storage?.persist?.();
}

/* Designs */

const metas = (value: Doc): PhotoMeta[] => value.photos.flatMap((id) => photos.get(id)?.meta ?? []);

function reportLeft(count: number): void {
  if (count > 0) {
    say(
      `Instagram takes ${MAX_SLIDES} slides, so ${count} ${count === 1 ? "photo has" : "photos have"} no place.`,
    );
  }
}

/** Lays out all photos again. */
function layOut(value: Doc): void {
  const all = metas(value);
  const result = plan({
    design: designOf(value.design),
    photos: all,
    words: { title: value.title, when: whenOf(all) },
    format: value.format,
    seed: value.seed,
  });
  value.layers = result.layers;
  value.slides = result.slides;
  value.touched = false;
  reportLeft(all.length - result.used);
}

function applyDesign(value: Doc, id: string): void {
  const design = designOf(id);
  value.design = id;
  value.palette = { ...PALETTES[design.palette].colors };
  value.backdrop = design.backdrop;

  if (!value.ownTitle) {
    value.title = design.titles[value.seed % design.titles.length]!;
  }

  if (!value.ownFilm) {
    value.film = { ...value.film, id: design.film };
  }

  layOut(value);
}

export function chooseDesign(id: string): void {
  const value = doc.value!;
  const wasTouched = value.touched;
  applyDesign(value, id);
  selectedId.value = undefined;
  commit(false);

  if (wasTouched) {
    say("The new design has replaced your changes.", true);
  }
}

/** Another layout in the same design, with other colours. */
export function shuffle(): void {
  const value = doc.value!;
  const wasTouched = value.touched;
  const design = designOf(value.design);
  const others = Object.values(PALETTES).filter(
    ({ colors }) => colors.paper !== value.palette.paper,
  );
  value.seed++;

  if (!value.ownTitle) {
    value.title = design.titles[value.seed % design.titles.length]!;
  }

  layOut(value);
  // Every third time it goes back to the colours that the design was made for.
  value.palette = {
    ...(value.seed % 3 === 1
      ? PALETTES[design.palette].colors
      : others[Math.floor(Math.random() * others.length)]!.colors),
  };
  selectedId.value = undefined;
  commit(false);

  if (wasTouched) {
    say("The new layout has replaced your changes.", true);
  }
}

export function setTitle(title: string): void {
  const value = doc.value!;
  value.title = title;
  value.ownTitle = true;

  for (const layer of value.layers) {
    if (layer.type === "text" && layer.role === "title") {
      layer.text = title;
    }
  }
}

export function setPalette(palette: Palette): void {
  doc.value!.palette = { ...palette };
  commit(false);
}

export function setFormat(format: FormatId): void {
  const value = doc.value!;

  if (value.touched) {
    changeFormat(value, format);
  } else {
    value.format = format;
    layOut(value);
  }

  commit(false);
}

/* Photos */

export async function addPhotos(files: File[]): Promise<void> {
  const project = doc.value!.id;
  const added = await read(files);
  const value = doc.value;

  // The project can be closed while large photos are read.
  if (added.length === 0 || value?.id !== project) {
    return;
  }

  const count = value.photos.length;
  value.photos.push(...added.map(({ meta }) => meta.id));

  if (value.touched) {
    const result = plan({
      design: designOf(value.design),
      photos: added.map(({ meta }) => meta),
      words: { title: value.title, when: whenOf(metas(value)) },
      format: value.format,
      seed: value.seed + count,
      after: { slides: value.slides, photos: count },
    });
    value.layers.push(...result.layers);
    value.slides = result.slides;
    reportLeft(added.length - result.used);
  } else {
    layOut(value);
  }

  commit(false);
  await keepPhotos(project, added);
}

export function removePhoto(id: string): void {
  const value = doc.value!;
  value.photos = value.photos.filter((photo) => photo !== id);

  if (value.touched) {
    for (const layer of value.layers) {
      if (layer.type === "photo" && layer.photo === id) {
        layer.photo = null;
      }
    }
  } else {
    layOut(value);
  }

  commit(false);
}

function putPhoto(layer: PhotoLayer, id: string | null): void {
  layer.photo = id;
  layer.zoom = 1;
  refocus(layer);
}

/** Changes the order. In a carousel that was edited by hand, only the photos move and the frames stay. */
export function movePhoto(from: number, to: number): void {
  const value = doc.value!;
  const [photo] = value.photos.splice(from, 1);
  value.photos.splice(to, 0, photo!);

  if (value.touched) {
    const frames = value.layers.filter((layer) => layer.type === "photo" && layer.photo);
    const shown = value.photos.filter((id) =>
      frames.some((layer) => layer.type === "photo" && layer.photo === id),
    );

    for (const [i, layer] of frames.entries()) {
      putPhoto(layer as PhotoLayer, shown[i % shown.length]!);
    }
  } else {
    layOut(value);
  }

  commit(false);
}

/** Shows the most interesting part again, after the photo or the shape of the frame changed. */
export function refocus(layer: PhotoLayer): void {
  const meta = layer.photo ? photos.get(layer.photo)?.meta : undefined;

  if (meta) {
    const inner = innerRect(layer.frame, layer.w, layer.h);
    Object.assign(layer, focusOf(meta, inner.w / inner.h));
  }
}

/** Puts a photo into a frame. When another frame had it, the two change places. */
export function usePhoto(layer: PhotoLayer, id: string): void {
  const before = layer.photo;
  const other = doc.value!.layers.find(
    (entry) => entry.type === "photo" && entry.photo === id && entry.id !== layer.id,
  );
  putPhoto(layer, id);

  if (other?.type === "photo") {
    putPhoto(other, before);
  }

  commit();
}

/* Layers */

/** Set by the stage: the slide in the middle of the screen. New things appear there. */
export const middleSlide = ref(0);

function add(layer: Layer): void {
  doc.value!.layers.push(layer);
  selectedId.value = layer.id;
  commit();
}

const center = (w: number, h: number) => ({
  id: newId(),
  x: middleSlide.value * WIDTH + (WIDTH - w) / 2,
  y: (heightOf(doc.value!) - h) / 2,
  w,
  rot: 0,
});

export function addText(options: Partial<TextLayer> & { font: string; text: string }): void {
  add({
    ...center(860, options.size ?? 60),
    type: "text",
    size: 60,
    color: "ink",
    align: "center",
    leading: 1.15,
    tracking: 0,
    caps: false,
    anchor: "top",
    lines: 0,
    ...options,
  });
}

export function addMark(mark: MarkKind): void {
  const [w, h] = MARKS[mark].size;
  add({ ...center(w, h), type: "mark", h, mark, color: mark === "tape" ? "soft" : "accent" });
}

/** Adds a frame with a photo that has no place yet. Without one, the frame stays empty. */
export function addFrame(): void {
  const value = doc.value!;
  const photo =
    value.photos.find(
      (id) => !value.layers.some((layer) => layer.type === "photo" && layer.photo === id),
    ) ?? null;
  const meta = photo ? photos.get(photo)?.meta : undefined;
  const shape = meta ? Math.min(1.5, Math.max(0.66, meta.w / meta.h)) : 0.8;
  const w = shape > 1 ? 800 : 620;
  const frame: FrameKind = designOf(value.design).frame;
  const layer: PhotoLayer = {
    ...center(w, w / shape),
    type: "photo",
    h: w / shape,
    photo,
    frame,
    fx: 0.5,
    fy: 0.5,
    zoom: 1,
    shadow: ["print", "instant", "stamp"].includes(frame),
  };
  refocus(layer);
  add(layer);
}

export function removeLayer(id = selectedId.value): void {
  const value = doc.value!;
  value.layers = value.layers.filter((layer) => layer.id !== id);
  selectedId.value = undefined;
  commit();
}

export function copyLayer(): void {
  const layer = selected.value;

  if (layer) {
    add({
      ...(JSON.parse(JSON.stringify(layer)) as Layer),
      id: newId(),
      x: layer.x + 50,
      y: layer.y + 50,
    });
  }
}

export function reorder(to: "front" | "back"): void {
  const value = doc.value!;
  const layer = selected.value;

  if (layer) {
    const others = value.layers.filter(({ id }) => id !== layer.id);
    value.layers = to === "front" ? [...others, layer] : [layer, ...others];
    commit();
  }
}

/** Lets a photo cover one or more whole slides, from the one where it is. */
export function spanSlides(layer: PhotoLayer, count: number): void {
  const value = doc.value!;
  const slide = Math.floor((layer.x + layer.w / 2) / WIDTH);
  const start = Math.max(0, Math.min(slide, MAX_SLIDES - count));
  value.slides = Math.max(value.slides, start + count);
  Object.assign(layer, { x: start * WIDTH, y: 0, w: count * WIDTH, h: heightOf(value), rot: 0 });
  layer.zoom = 1;
  refocus(layer);
  commit();
}

/* Slides */

export function addSlide(after: number): void {
  const value = doc.value!;

  if (value.slides >= MAX_SLIDES) {
    say(`Instagram takes ${MAX_SLIDES} slides at most.`);

    return;
  }

  const edge = (after + 1) * WIDTH;
  value.slides++;

  for (const layer of value.layers) {
    const { x, w } = boxOf(layer);

    if (x + w / 2 > edge) {
      layer.x += WIDTH;
    }
  }

  commit();
}

export function removeSlide(slide: number): void {
  const value = doc.value!;

  if (value.slides === 1) {
    return;
  }

  const middle = (layer: Layer) => layer.x + layer.w / 2;
  const [from, to] = [slide * WIDTH, (slide + 1) * WIDTH];
  value.layers = value.layers.filter((layer) => middle(layer) < from || middle(layer) >= to);

  for (const layer of value.layers) {
    if (middle(layer) >= to) {
      layer.x -= WIDTH;
    }
  }

  value.slides--;
  selectedId.value = undefined;
  commit();
}
