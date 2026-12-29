import { computed, reactive, ref, shallowReactive, shallowRef, watch } from "vue";
import { toBlob } from "../lib/canvas";
import { contrast } from "../lib/color";
import { Darkroom } from "../lib/darkroom";
import {
  BLANK_SLIDES,
  DESIGNS,
  blank,
  designOf,
  firstDesign,
  followPhoto,
  gridOf,
  plan,
  planGrid,
  whenOf,
} from "../lib/designs";
import { focusOf } from "../lib/focus";
import { loadFonts } from "../lib/fonts";
import { COLUMNS, MAX_SLIDES, TILE, WIDTH, changeFormat, heightOf } from "../lib/formats";
import { innerRect } from "../lib/frames";
import { boundsOf, type Rect } from "../lib/geometry";
import { placesOf, type Layout } from "../lib/layouts";
import { MARKS } from "../lib/marks";
import { MONO, PALETTES } from "../lib/palettes";
import { formatExif, readMetadata, readPhoto, type Photo } from "../lib/photos";
import { newId } from "../lib/random";
import { drawPart, type Pictures } from "../lib/render";
import {
  ConflictError,
  deleteProject,
  listProjects,
  loadProject,
  saveCover,
  saveProject,
  type Project,
} from "../lib/store";
import { forgetLayouts, layoutText } from "../lib/text";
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

/** What is changing right now, when that is a row of small changes. */
const gesture = ref("");

export const canUndo = computed(() => past.value.length > 0 || gesture.value !== "");
export const canRedo = computed(() => future.value.length > 0);

/** Ends one step that can be undone. */
export function commit(byHand = true): void {
  clearTimeout(settling);
  gesture.value = "";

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

let settling = 0;

/** Many small changes of one kind, such as the turns of a mouse wheel, are one step to undo. */
export function changeBit(kind: string, change: () => void): void {
  if (gesture.value !== kind) {
    endGesture();
  }

  change();
  doc.value!.touched = true;
  gesture.value = kind;
  clearTimeout(settling);
  settling = window.setTimeout(() => commit(), 400);
}

/** Has to run before any other change, or that change and the small ones become one step. */
export function endGesture(): void {
  if (gesture.value) {
    commit();
  }
}

function travel(from: typeof past, to: typeof past): void {
  // A change that is not a step yet would be lost.
  commit();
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

/** Why the newest changes are not stored. The editor shows it until it is solved. */
export const problem = ref("");
let saving = 0;
let knownFonts = "";
/** The document as it is in the storage, and the stamp of that version. */
let saved: { text: string; stamp?: string } = { text: "" };
/** Saves run one after the other, so an old version never replaces a newer one. */
let lastSave: Promise<unknown> = Promise.resolve();
let lastCover: Promise<unknown> = Promise.resolve();
/** False while the cover shows plain photos, because their film was not ready. */
let isCoverDone = true;

const isSaved = () => JSON.stringify(doc.value) === saved.text;

/** True while closing the page would lose something. */
export const isUnsaved = (): boolean =>
  importing.total > 0 || (doc.value !== undefined && !isSaved());

watch(
  doc,
  (value) => {
    redraw();

    if (!value) {
      return;
    }

    const texts = value.layers.filter((layer) => layer.type === "text");
    // The fonts come in parts for different alphabets, so new letters can need another part.
    const key = texts
      .map(({ font, text }) => font + [...new Set(text)].filter((c) => c > "~").join(""))
      .join();

    if (key !== knownFonts) {
      knownFonts = key;
      void loadFonts(texts).then(() => {
        forgetLayouts();
        redraw();
      });
    }

    clearTimeout(saving);
    saving = window.setTimeout(() => void saveNow(), 400);
  },
  { deep: true },
);

watch(
  () => doc.value?.film.id,
  () => darkroom.skipWaiting(),
);

/** Saves the newest changes. Returns false when they are not stored. */
export function saveNow(): Promise<boolean> {
  clearTimeout(saving);
  const result = lastSave.then(save);
  lastSave = result;

  return result;
}

async function save(): Promise<boolean> {
  const mine = session;

  if (!doc.value || isSaved()) {
    problem.value = "";

    return true;
  }

  const text = JSON.stringify(doc.value);
  const value = JSON.parse(text) as Doc;

  try {
    const stamp = await saveProject(value, photos, saved.stamp);

    // The project was closed without waiting for this.
    if (mine !== session) {
      return false;
    }

    saved = { text, stamp };
    problem.value = "";
    isCoverDone = false;
    // Not a part of the save, so the next one does not have to wait for a picture.
    lastCover = lastCover.then(() => makeCover(value, stamp));
  } catch (error) {
    console.error(error);

    if (mine === session) {
      problem.value =
        error instanceof ConflictError
          ? "This project was changed or deleted in another tab. Close it here, then open it again."
          : "Your browser has no room to keep this project. Save the pictures before you close the page.";
    }

    return false;
  }

  return true;
}

/** Draws the first slides for the list of projects. Photos whose film is not ready are plain. */
async function makeCover(value: Doc, stamp: string): Promise<void> {
  if (stamp !== saved.stamp) {
    return;
  }

  const count = Math.min(3, value.slides);
  const used = new Set(
    value.layers.flatMap((layer) =>
      layer.type === "photo" && layer.photo && layer.x < count * WIDTH ? [layer.photo] : [],
    ),
  );

  if (value.backdrop === "blur" && value.photos[0]) {
    used.add(value.photos[0]);
  }

  const plain = new Map<string, ImageBitmap>();

  try {
    for (const id of used) {
      const thumb = photos.get(id)?.thumb;

      if (thumb) {
        plain.set(id, await createImageBitmap(thumb));
      }
    }

    let isDone = true;
    const get = (photo: string, film: string) => {
      const picture = darkroom.ready(photo, film, value.film);
      isDone &&= picture !== undefined;

      return picture ?? plain.get(photo);
    };
    const canvas = document.createElement("canvas");
    const scale = value.rows ? 0.15 : 0.3;
    canvas.width = WIDTH * scale * count;
    canvas.height = heightOf(value) * scale;
    drawPart(canvas.getContext("2d")!, value, { get, small: get }, { from: 0, count, scale });
    await saveCover(value.id, stamp, await toBlob(canvas, "jpeg", 0.8));

    if (stamp === saved.stamp) {
      isCoverDone = isDone;
    }
  } catch (error) {
    // The project itself is safe.
    console.error(error);
  } finally {
    for (const picture of plain.values()) {
      picture.close();
    }
  }
}

/* Projects */

/**
 * Goes up when another project is opened or closed. Work that began before, such as reading large photos, sees that its
 * project is gone.
 */
let session = 0;

export async function refreshProjects(): Promise<void> {
  try {
    projects.value = await listProjects();
  } catch (error) {
    console.error(error);
    say("Your browser does not let this site keep projects. Private windows often do that.");
  }
}

function openDoc(value: Doc, added: Photo[], stamp?: string): void {
  darkroom.clear();
  photos.clear();

  for (const photo of added) {
    photos.set(photo.meta.id, photo);
  }

  doc.value = value;
  current = JSON.stringify(value);
  saved = { text: stamp ? current : "", stamp };
  past.value = [];
  future.value = [];
  selectedId.value = undefined;
  middleSlide.value = 0;
  problem.value = "";
}

const pendingExif = new Set<string>();

/** Reconciles automatic camera EXIF stamps against their bound photo frames, dropping orphaned or empty ones. */
function reconcileExifStamps(value: Doc): boolean {
  const frames = new Map(
    value.layers
      .filter((layer): layer is PhotoLayer => layer.type === "photo")
      .map((layer) => [layer.id, layer]),
  );
  let changed = false;

  for (let i = value.layers.length - 1; i >= 0; i--) {
    const layer = value.layers[i]!;

    if (layer.type !== "text" || !layer.follows?.exif) {
      continue;
    }

    const frame = frames.get(layer.follows.frame);

    if (!frame || !frame.photo) {
      value.layers.splice(i, 1);
      changed = true;
      continue;
    }

    if (pendingExif.has(frame.photo)) {
      continue;
    }

    const stamp = formatExif(photos.get(frame.photo)?.meta.exif);

    if (!stamp) {
      value.layers.splice(i, 1);
      changed = true;
    } else if (layer.text !== stamp) {
      layer.text = stamp;
      clampLayerInCanvas(layer, value);
      changed = true;
    }
  }

  return changed;
}

/** Lazily recovers camera EXIF from stored photo bytes for projects created before EXIF extraction. */
async function recoverExif(stored: Photo[], mine: number): Promise<void> {
  pendingExif.clear();

  for (const photo of stored) {
    if (photo.meta.exif === undefined) {
      pendingExif.add(photo.meta.id);
    }
  }

  let found = false;

  for (const photo of stored) {
    if (mine !== session) {
      pendingExif.clear();

      return;
    }

    if (!pendingExif.has(photo.meta.id)) {
      continue;
    }

    const { exif } = await readMetadata(photo.blob);
    pendingExif.delete(photo.meta.id);

    if (mine !== session) {
      pendingExif.clear();

      return;
    }

    if (exif) {
      photo.meta.exif = exif;
      // Trigger shallowReactive Map update so Vue computed properties re-read EXIF.
      photos.set(photo.meta.id, { ...photo, meta: { ...photo.meta, exif } });
      found = true;
    }
  }

  if (mine === session && doc.value) {
    const updated = reconcileExifStamps(doc.value);

    if (found || updated) {
      redraw();
    }
  }
}

export async function openProject(id: string): Promise<void> {
  const mine = ++session;

  try {
    const found = await loadProject(id);

    if (mine !== session) {
      return;
    }

    if (!found) {
      say("This project was deleted in another tab.");
      await refreshProjects();

      return;
    }

    const { project, photos: stored } = found;
    const value = project.doc;
    const ids = new Set(stored.map(({ meta }) => meta.id));

    // The first version did not know grids, and could change one into a carousel without taking the rows away.
    if (
      value.rows &&
      !((gridOf(value.design) || value.design === blank.id) && value.slides === COLUMNS)
    ) {
      delete value.rows;
    }

    openDoc(value, stored, project.stamp);
    void recoverExif(stored, mine);

    if (value.photos.some((photo) => !ids.has(photo))) {
      value.photos = value.photos.filter((photo) => ids.has(photo));

      for (const layer of value.layers) {
        if (layer.type === "photo" && layer.photo && !ids.has(layer.photo)) {
          layer.photo = null;
        }
      }

      reconcileExifStamps(value);
      say("Your browser has lost some photos of this project. Their frames are empty now.");
    }
  } catch (error) {
    console.error(error);
    say("This project could not be opened. Reload the page and try again.");
  }
}

let closing: Promise<void> | undefined;

/** Goes back to the list. When the changes cannot be stored, the project stays open. */
export function closeProject(): Promise<void> {
  closing ??= saveAndLeave().finally(() => (closing = undefined));

  return closing;
}

async function saveAndLeave(): Promise<void> {
  const mine = session;

  // Again when something changed while it was saving.
  do {
    commit();

    if (!(await saveNow()) || mine !== session) {
      return;
    }
  } while (!isSaved());

  await lastCover;

  if (!isCoverDone) {
    await makeCover(JSON.parse(saved.text) as Doc, saved.stamp!);
  }

  if (mine === session && isSaved()) {
    await leaveProject();
  }
}

/** Goes back to the list, and keeps the version that was stored last. */
export async function leaveProject(): Promise<void> {
  session++;
  clearTimeout(saving);
  clearTimeout(settling);
  gesture.value = "";
  doc.value = undefined;
  saved = { text: "" };
  selectedId.value = undefined;
  toast.value = undefined;
  problem.value = "";
  photos.clear();
  darkroom.clear();
  await lastSave;
  await refreshProjects();
}

export async function removeProject(id: string): Promise<void> {
  await deleteProject(id).catch((error: unknown) => {
    console.error(error);
    say("This project could not be deleted. Reload the page and try again.");
  });
  await refreshProjects();
}

/** Reads run one after the other, so photos keep the order in which people added them. */
let lastRead: Promise<unknown> = Promise.resolve();

function read(files: File[], isWanted: () => boolean): Promise<Photo[]> {
  importing.total += files.length;
  const result = lastRead.then(() => readAll(files, isWanted));
  // Only when it ended, and not its photos, which would stay in memory.
  lastRead = result.then(() => undefined);

  return result;
}

async function readAll(files: File[], isWanted: () => boolean): Promise<Photo[]> {
  const added: Photo[] = [];
  let failed = 0;

  // One at a time: some phones run out of memory when they decode many large photos at once.
  for (const file of files) {
    if (isWanted()) {
      try {
        added.push(await readPhoto(file));
      } catch (error) {
        console.error(error);
        failed++;
      }
    }

    importing.done++;
  }

  if (importing.done === importing.total) {
    importing.done = 0;
    importing.total = 0;
  }

  if (failed > 0) {
    say(
      failed === 1
        ? "One file could not be opened as a photo."
        : `${failed} files could not be opened as photos.`,
    );
  }

  return added;
}

export async function startProject(
  files: File[] | Promise<File[]>,
  isGrid: boolean,
  design?: string,
): Promise<void> {
  const mine = ++session;
  const isWanted = () => mine === session;
  const added = await read(await files, isWanted);

  if (added.length > 0 && isWanted()) {
    await begin(added, isGrid ? 3 : undefined, firstDesign(isGrid, added.length, design));
  }
}

/** Starts with empty slides, for people who want to place everything by hand. */
export async function startBlank(isGrid: boolean): Promise<void> {
  session++;
  await begin([], isGrid ? 3 : undefined, blank.id);
}

async function begin(added: Photo[], rows: number | undefined, design: string): Promise<void> {
  const value: Doc = {
    version: 1,
    id: newId(),
    title: "",
    design: "",
    seed: 1,
    format: "portrait",
    slides: 1,
    rows,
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
  openDoc(value, added);
  report(applyDesign(doc.value!, design));
  // The first layout is where undo ends.
  current = JSON.stringify(doc.value);
  await saveNow();
  // Asks the browser not to throw the project away when the disk gets full.
  void navigator.storage?.persist?.();
}

/* Designs */

const metas = (value: Doc): PhotoMeta[] => value.photos.flatMap((id) => photos.get(id)?.meta ?? []);

/** Says what the new layout has replaced, and how many photos it has no place for. */
function report(left: number, replaced = ""): void {
  const reason = doc.value!.rows
    ? "This design shows fewer photos"
    : `Instagram takes ${MAX_SLIDES} slides`;
  const missing = left
    ? `${reason}, so ${left} ${left === 1 ? "photo has" : "photos have"} no place.`
    : "";

  if (replaced || missing) {
    say(`${replaced} ${missing}`.trim(), replaced !== "");
  }
}

const carouselOf = (id: string) => DESIGNS.find((design) => design.id === id) ?? DESIGNS[0]!;

/** Lays out all photos again. Returns how many have no place. */
function layOut(value: Doc): number {
  const known = designOf(value.design);

  // Projects of an earlier version can have a design that is gone. Their colours do not fit to another one.
  if (known.id !== value.design) {
    return applyDesign(value, known.id);
  }

  // Also for a design that got another film since then.
  if (!value.ownFilm) {
    value.film = { ...value.film, id: known.film };
  }

  if (known === blank) {
    value.layers = [];
    value.slides = value.rows ? COLUMNS : BLANK_SLIDES;
    value.touched = false;

    return 0;
  }

  const all = metas(value);
  const { rows, format, seed } = value;
  const words = { title: value.title, when: whenOf(all) };
  const result = rows
    ? planGrid({ design: gridOf(value.design)!, photos: all, words, rows, seed })
    : plan({ design: carouselOf(value.design), photos: all, words, format, seed });
  value.layers = result.layers;
  value.slides = result.slides;
  value.touched = false;

  return all.length - result.used;
}

function applyDesign(value: Doc, id: string): number {
  const design = designOf(id);
  value.design = id;
  value.palette = { ...PALETTES[design.palette].colors };
  value.backdrop = design.backdrop;

  if (design !== blank) {
    value.rows = gridOf(id) && (value.rows ?? 3);
  }

  if (!value.ownTitle) {
    value.title = design.titles[value.seed % design.titles.length]!;
  }

  return layOut(value);
}

export function chooseDesign(id: string): void {
  const value = doc.value!;
  const wasTouched = value.touched;
  const left = applyDesign(value, id);
  selectedId.value = undefined;
  commit(false);
  report(left, wasTouched ? "The new design has replaced your changes." : "");
}

/** Another layout in the same design, with other colours. What people placed by hand only gets other colours. */
export function shuffle(): void {
  const value = doc.value!;
  const design = designOf(value.design);
  const isOwn = design === blank;
  const wasTouched = value.touched && !isOwn;
  const fitting = MONO.includes(design.palette)
    ? MONO.map((id) => PALETTES[id])
    : Object.values(PALETTES);
  value.seed++;

  if (!value.ownTitle) {
    value.title = design.titles[value.seed % design.titles.length]!;
  }

  const left = isOwn ? 0 : layOut(value);
  const hasColoredWords = value.layers.some(
    (layer) => layer.type === "text" && layer.color === "accent",
  );
  const others = fitting.filter(
    ({ colors }) =>
      colors.paper !== value.palette.paper &&
      (!hasColoredWords || contrast(colors.paper, colors.accent) >= 3),
  );
  // Every third time it goes back to the colours that the design was made for.
  value.palette = {
    ...(value.seed % 3 === 1
      ? PALETTES[design.palette].colors
      : others[Math.floor(Math.random() * others.length)]!.colors),
  };
  selectedId.value = undefined;
  commit(false);
  report(left, wasTouched ? "The new layout has replaced your changes." : "");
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

/** Between a carousel and one picture over the profile grid. */
export function setKind(isGrid: boolean): void {
  const value = doc.value!;

  if (isGrid === Boolean(value.rows)) {
    return;
  }

  if (value.design === blank.id) {
    value.rows = isGrid ? 3 : undefined;
    chooseDesign(blank.id);
  } else {
    chooseDesign(firstDesign(isGrid, value.photos.length));
  }
}

export function setRows(rows: number): void {
  const value = doc.value!;

  if (rows === value.rows) {
    return;
  }

  const wasTouched = value.touched;
  value.rows = rows;
  // Frames for three rows would be stretched too much in one.
  const left = layOut(value);
  selectedId.value = undefined;
  commit(false);
  report(left, wasTouched ? "The new layout has replaced your changes." : "");
}

export function setFormat(format: FormatId): void {
  const value = doc.value!;

  if (value.touched) {
    changeFormat(value, format);
  } else {
    value.format = format;
    report(layOut(value));
  }

  commit(false);
}

/* Photos */

/** The new photos go into this frame first, when it is still empty. */
export async function addPhotos(files: File[], frame?: string): Promise<void> {
  const mine = session;
  const isWanted = () => mine === session;
  const added = await read(files, isWanted);
  const value = doc.value;

  if (added.length === 0 || !value || !isWanted()) {
    return;
  }

  endGesture();
  const count = value.photos.length;

  for (const photo of added) {
    photos.set(photo.meta.id, photo);
    value.photos.push(photo.meta.id);
  }

  if (value.design === blank.id) {
    const waiting = added.map(({ meta }) => meta.id);

    for (const layer of value.layers.toSorted(
      (a, b) => Number(b.id === frame) - Number(a.id === frame),
    )) {
      if (layer.type === "photo" && !layer.photo && !layer.locked && waiting.length > 0) {
        putPhoto(layer, waiting.shift()!);
      }
    }

    if (waiting.length > 0) {
      say("New photos wait in Photos. Tap one there to put it on a slide.");
    }
  } else if (value.touched && value.rows) {
    say(
      "Your layout stays as it is. To use a new photo, select a frame and choose the photo there.",
    );
  } else if (value.touched) {
    const result = plan({
      design: carouselOf(value.design),
      photos: added.map(({ meta }) => meta),
      words: { title: value.title, when: whenOf(metas(value)) },
      format: value.format,
      seed: value.seed + count,
      after: { slides: value.slides, photos: count },
    });
    value.layers.push(...result.layers);
    value.slides = result.slides;
    report(added.length - result.used);
  } else {
    report(layOut(value));
  }

  commit(false);
}

export function removePhoto(id: string): void {
  const value = doc.value!;
  value.photos = value.photos.filter((photo) => photo !== id);

  if (value.touched) {
    // Snapshot layers because putPhoto -> followPhoto may splice out bound EXIF stamps.
    for (const layer of value.layers.slice()) {
      if (layer.type === "photo" && layer.photo === id) {
        putPhoto(layer, null);
      }
    }
  } else {
    report(layOut(value));
  }

  commit(false);
}

function putPhoto(layer: PhotoLayer, id: string | null): void {
  const value = doc.value!;
  const metaOf = (photo: string | null) => (photo ? photos.get(photo)?.meta : undefined);
  const keepPending = Boolean(id && pendingExif.has(id));
  followPhoto(value.layers, layer.id, metaOf(layer.photo), metaOf(id), keepPending);

  for (const other of value.layers) {
    if (other.type === "text" && other.follows?.exif && other.follows.frame === layer.id) {
      clampLayerInCanvas(other, value);
    }
  }

  layer.photo = id;
  layer.zoom = 1;
  refocus(layer);
}

/** Decides on which side of a fold a layer is, also when it lies right across it. */
const middleOf = ({ x, w }: Layer) => x + w / 2;

/** The same for all photos in a turned strip, so they are read from top to bottom. */
const columnOf = (value: Doc, layer: PhotoLayer) =>
  value.rows
    ? middleOf(layer)
    : Math.round(
        middleOf(layer) +
          (layer.y + layer.h / 2 - heightOf(value) / 2) * Math.tan((layer.rot * Math.PI) / 180),
      );

const rowOf = (value: Doc, { y, h }: PhotoLayer) =>
  value.rows ? Math.floor((y + h / 2) / TILE) : 0;

/** The photos in the order in which people see them, then the ones that are in no frame. */
export const photoOrder = computed(() => {
  const value = doc.value;

  if (!value) {
    return [];
  }

  const shown = value.layers
    .flatMap((layer) =>
      layer.type === "photo" && layer.photo ? [{ ...layer, photo: layer.photo }] : [],
    )
    // A grid is read row by row. In a carousel, only frames above each other go from top to bottom.
    .toSorted(
      (a, b) =>
        rowOf(value, a) - rowOf(value, b) || columnOf(value, a) - columnOf(value, b) || a.y - b.y,
    )
    .map(({ photo }) => photo);

  return [...new Set([...shown, ...value.photos])];
});

/** Changes the order. The frames stay, and each one shows the photo that is now in its place of the order. */
export function movePhoto(from: number, to: number): void {
  const value = doc.value!;
  const before = photoOrder.value;
  const after = before.toSpliced(from, 1).toSpliced(to, 0, before[from]!);
  const locked = value.layers.flatMap((layer) =>
    layer.type === "photo" && layer.locked ? [layer.photo] : [],
  );
  const isFree = (id: string) => !locked.includes(id);
  const [free, moved] = [before.filter(isFree), after.filter(isFree)];

  // Snapshot layers because putPhoto -> followPhoto may splice out bound EXIF stamps.
  for (const layer of value.layers.slice()) {
    if (layer.type === "photo" && layer.photo && isFree(layer.photo)) {
      const next = moved[free.indexOf(layer.photo)]!;

      if (next !== layer.photo) {
        putPhoto(layer, next);
      }
    }
  }

  value.photos = after;
  // Counts as made by hand: a new layout could put the photos back, because it looks for frames that fit.
  commit();
}

/** Shows the most interesting part again, after the photo or the shape of the frame changed. */
export function refocus(layer: PhotoLayer): void {
  const meta = layer.photo ? photos.get(layer.photo)?.meta : undefined;

  if (meta) {
    const inner = innerRect(layer.frame, layer.w, layer.h);
    Object.assign(layer, focusOf(meta, inner.w / inner.h));
  }
}

/** Puts a photo into a frame. When another frame had it, the two change places. A locked one keeps it. */
export function usePhoto(layer: PhotoLayer, id: string): void {
  const before = layer.photo;
  const other = doc.value!.layers.find(
    (entry) =>
      entry.type === "photo" && entry.photo === id && entry.id !== layer.id && !entry.locked,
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

/** A grid is seen as a whole, so new things have to be larger to look the same, but they still have to fit. */
const enlarge = (w: number, h: number) =>
  doc.value!.rows ? Math.min(2, (COLUMNS * WIDTH * 0.9) / w, (heightOf(doc.value!) * 0.9) / h) : 1;

const center = (w: number, h: number) => ({
  id: newId(),
  x:
    (doc.value!.rows ? 1 : Math.min(middleSlide.value, doc.value!.slides - 1)) * WIDTH +
    (WIDTH - w) / 2,
  y: (heightOf(doc.value!) - h) / 2,
  w,
  rot: 0,
});

export function addText({
  size = 60,
  ...options
}: Partial<TextLayer> & { font: string; text: string }): void {
  const larger = enlarge(860, size);
  add({
    ...center(860 * larger, size * larger),
    type: "text",
    size: size * larger,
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
  const larger = enlarge(...MARKS[mark].size);
  const [w, h] = [MARKS[mark].size[0] * larger, MARKS[mark].size[1] * larger];
  add({ ...center(w, h), type: "mark", h, mark, color: mark === "tape" ? "soft" : "accent" });
}

/** Nudges a text layer (accounting for rotated & padded bounds) strictly inside the canvas. */
function clampLayerInCanvas(layer: TextLayer, value: Doc, margin = 16): void {
  const canvasW = value.slides * WIDTH;
  const canvasH = heightOf(value);
  const padX = layer.bg ? layer.size * 0.36 : 0;
  const padY = layer.bg ? layer.size * 0.22 : 0;
  const box = boundsOf(layer);

  if (box.x - padX < margin) {
    layer.x += margin - (box.x - padX);
  } else if (box.x + box.w + padX > canvasW - margin) {
    layer.x -= box.x + box.w + padX - (canvasW - margin);
  }

  if (box.y - padY < margin) {
    layer.y += margin - (box.y - padY);
  } else if (box.y + box.h + padY > canvasH - margin) {
    layer.y -= box.y + box.h + padY - (canvasH - margin);
  }
}

/** Places a crisp monospace camera EXIF stamp aligned with the photo, clamped inside the canvas and guaranteed readable. */
export function stampExif(layer: PhotoLayer): void {
  const meta = layer.photo ? photos.get(layer.photo)?.meta : undefined;
  const text = formatExif(meta?.exif);

  if (!text) {
    return;
  }

  const value = doc.value!;
  const canvasW = value.slides * WIDTH;
  const canvasH = heightOf(value);
  const size = Math.round(Math.max(24, Math.min(44, layer.w * 0.036)));
  const w = Math.max(220, Math.min(Math.max(layer.w - 32, 320), canvasW - 32, 920));
  const draft: TextLayer = {
    id: newId(),
    type: "text",
    text,
    x: 0,
    y: 0,
    w,
    rot: layer.rot,
    font: "mono",
    size,
    color: "#ffffff",
    align: "center",
    leading: 1.2,
    tracking: 0.04,
    caps: true,
    anchor: "top",
    lines: 2,
    follows: { frame: layer.id, exif: true },
  };
  const measured = layoutText(draft);
  const rad = (layer.rot * Math.PI) / 180;
  const cx = layer.x + layer.w / 2;
  const cy = layer.y + layer.h / 2;
  const belowOffset = layer.h / 2 + 18 + measured.height / 2;
  const belowX = Math.max(16, Math.min(canvasW - w - 16, cx - Math.sin(rad) * belowOffset - w / 2));
  const belowY = cy + Math.cos(rad) * belowOffset - measured.height / 2;
  const fitsBelow =
    Math.abs(layer.rot) < 0.5 &&
    (value.backdrop === "plain" || value.backdrop === "paper") &&
    belowY >= 16 &&
    belowY + measured.height <= canvasH - 16 &&
    belowX >= 16 &&
    belowX + w <= canvasW - 16;

  // Only place unboxed text below the photo if nothing (photos, marks, text) sits behind that rectangle.
  const hasOverlapBelow =
    fitsBelow &&
    value.layers.some((other) => {
      if (other.id === layer.id) {
        return false;
      }

      const box = boundsOf(other);

      return (
        box.x < belowX + w + 8 &&
        box.x + box.w > belowX - 8 &&
        box.y < belowY + measured.height + 8 &&
        box.y + box.h > belowY - 8
      );
    });

  if (fitsBelow && !hasOverlapBelow && contrast(value.palette.paper, value.palette.ink) >= 4.5) {
    const placed: TextLayer = { ...draft, x: belowX, y: belowY, color: "ink", anchor: "top" };
    clampLayerInCanvas(placed, value);
    add(placed);

    return;
  }

  // Place cleanly inside the rotated photo's lower margin with a contrasting pill and clamped rotated bounds.
  const insideOffset = Math.max(0, layer.h / 2 - measured.height / 2 - 26);
  const placed: TextLayer = {
    ...draft,
    x: cx - Math.sin(rad) * insideOffset - w / 2,
    y: cy + Math.cos(rad) * insideOffset - measured.height / 2,
    color: "#ffffff",
    bg: "rgb(15 15 15 / 0.78)",
    anchor: "top",
  };
  clampLayerInCanvas(placed, value);
  add(placed);
}

/** The photos that are in no frame. */
const unused = (value: Doc): string[] =>
  value.photos.filter(
    (id) => !value.layers.some((layer) => layer.type === "photo" && layer.photo === id),
  );

/** Adds a frame with this photo, or with one that has no place yet. Without one, the frame stays empty. */
export function addFrame(photo = unused(doc.value!)[0] ?? null): void {
  const value = doc.value!;
  const meta = photo ? photos.get(photo)?.meta : undefined;
  const shape = meta ? Math.min(1.5, Math.max(0.66, meta.w / meta.h)) : 0.8;
  const width = shape > 1 ? 800 : 620;
  const w = width * enlarge(width, width / shape);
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

/** The slide in the middle of the screen, or the whole grid. */
const middleArea = (value: Doc): Rect => ({
  x: value.rows ? 0 : Math.min(middleSlide.value, value.slides - 1) * WIDTH,
  y: 0,
  w: value.rows ? COLUMNS * WIDTH : WIDTH,
  h: heightOf(value),
});

/**
 * Puts photos in the places of a layout. The ones that are on the slide already move there, then come photos without a
 * place. What is left over leaves the slide, but stays in the project.
 */
export function useLayout(layout: Layout): void {
  const value = doc.value!;
  const area = middleArea(value);
  const isIn = (layer: Layer) =>
    middleOf(layer) >= area.x && middleOf(layer) < area.x + area.w && layer.w < area.w * 1.5;
  const here = value.layers.filter(
    (layer): layer is PhotoLayer => layer.type === "photo" && !layer.locked && isIn(layer),
  );
  const others = unused(value);
  // An empty frame must not push a photo off the slide.
  const known = here.toSorted((a, b) => Number(!a.photo) - Number(!b.photo));
  const frames = placesOf(layout, area).map((place, i): PhotoLayer => {
    const layer: PhotoLayer = {
      ...(known[i] ?? { id: newId(), type: "photo" }),
      ...place,
      photo: known[i]?.photo ?? others.shift() ?? null,
      rot: 0,
      frame: "none",
      fx: 0.5,
      fy: 0.5,
      zoom: 1,
      shadow: false,
    };
    refocus(layer);

    return layer;
  });
  const rest = value.layers.filter((layer) => !here.some(({ id }) => id === layer.id));
  const keptFrameIds = new Set(frames.map(({ id }) => id));
  const removedFrameIds = new Set(here.map(({ id }) => id).filter((id) => !keptFrameIds.has(id)));
  // Drop automatic EXIF stamps whose photo frames were removed by the layout change.
  const cleaned = rest.filter(
    (layer) =>
      !(layer.type === "text" && layer.follows?.exif && removedFrameIds.has(layer.follows.frame)),
  );
  // Place replacement frames above opaque structural template backdrops (blocks, filmstrips) but behind words and foreground artwork.
  const isBackdropMark = (layer: Layer) =>
    layer.type === "mark" && (layer.mark === "block" || layer.mark === "filmstrip");
  let lastBackdrop = -1;

  for (let i = 0; i < cleaned.length; i++) {
    if (isIn(cleaned[i]!) && isBackdropMark(cleaned[i]!)) {
      lastBackdrop = i;
    }
  }

  const words = cleaned.findIndex((layer) => layer.type === "text" && isIn(layer));
  const before = here[0] && value.layers[value.layers.indexOf(here[0]) - 1];
  const base = here[0] ? (before ? cleaned.indexOf(before) + 1 : 0) : cleaned.length;
  const aboveBackdrops = Math.max(base, lastBackdrop + 1);
  const at = words < 0 ? aboveBackdrops : Math.min(words, aboveBackdrops);
  value.layers = cleaned.toSpliced(at, 0, ...frames);
  selectedId.value = undefined;
  commit();

  if (here.length > 0) {
    const left = known.slice(frames.length).filter(({ photo }) => photo).length;
    say(
      left > 0
        ? `The new layout has no place for ${left} ${left === 1 ? "photo" : "photos"}.`
        : "The new layout has replaced the old one.",
      true,
    );
  }
}

/** The slide where a layer begins. A wide photo stays on the first of its slides. */
export const slideOf = ({ x, w }: Layer): number =>
  Math.min(doc.value!.slides - 1, Math.max(0, Math.floor((x + Math.min(w, WIDTH) / 2) / WIDTH)));

/** Moves a layer to an edge or the middle of its slide, or of the grid. */
export function alignLayer(
  layer: Layer,
  side: "left" | "middle" | "right" | "top" | "center" | "bottom",
) {
  const value = doc.value!;
  const bounds = boundsOf(layer);
  const width = value.rows ? COLUMNS * WIDTH : WIDTH;
  const left = value.rows ? 0 : slideOf(layer) * WIDTH;
  const [freeX, freeY] = [width - bounds.w, heightOf(value) - bounds.h];
  const share = { left: 0, middle: 0.5, right: 1, top: 0, center: 0.5, bottom: 1 }[side];

  if (side === "left" || side === "middle" || side === "right") {
    layer.x += left + freeX * share - bounds.x;
  } else {
    layer.y += freeY * share - bounds.y;
  }

  commit();
}

/**
 * The layers that can be seen on this slide, the highest one first. A grid shows all of them. What lies outside of the
 * carousel belongs to its first or last slide, or nobody could find it again.
 */
export function layersOn(slide: number): Layer[] {
  const value = doc.value!;

  return value.layers
    .filter((layer) => {
      const { x, w } = boundsOf(layer);

      return (
        value.rows ||
        ((x < (slide + 1) * WIDTH - 1 || slide === value.slides - 1) &&
          (x + w > slide * WIDTH + 1 || slide === 0))
      );
    })
    .toReversed();
}

/** Moves a layer in the pile to the other side of this one. */
export function movePast(a: Layer, b: Layer): void {
  const { layers } = doc.value!;
  const [from, to] = [layers.indexOf(a), layers.indexOf(b)];
  doc.value!.layers = layers.toSpliced(from, 1).toSpliced(to, 0, a);
  commit();
}

export function toggleLock(layer: Layer): void {
  layer.locked = !layer.locked;
  commit();
}

export function removeLayer(id = selectedId.value): void {
  const value = doc.value!;
  value.layers = value.layers.filter(
    (layer) =>
      layer.id !== id &&
      !(layer.type === "text" && layer.follows?.exif && layer.follows.frame === id),
  );
  selectedId.value = undefined;
  commit();
}

export function copyLayer(): void {
  const layer = selected.value;

  if (layer) {
    add({
      ...(JSON.parse(JSON.stringify(layer)) as Layer),
      id: newId(),
      locked: undefined,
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
  // A wide photo starts on the slide where it is now, so pressing the button again does not move it.
  const start = Math.min(slideOf(layer), MAX_SLIDES - count);
  value.slides = Math.max(value.slides, start + count);
  fill(layer, { x: start * WIDTH, y: 0, w: count * WIDTH, h: heightOf(value) });
}

/** Lets a photo cover the tile or the row where it is, or the whole grid. */
export function fillGrid(layer: PhotoLayer, part: "post" | "row" | "grid"): void {
  const value = doc.value!;
  const tile = (middle: number, size: number, count: number) =>
    Math.min(count - 1, Math.max(0, Math.floor(middle / size)));
  const column = part === "post" ? tile(middleOf(layer), WIDTH, COLUMNS) : 0;
  const row = part === "grid" ? 0 : tile(layer.y + layer.h / 2, TILE, value.rows!);
  fill(layer, {
    x: column * WIDTH,
    y: row * TILE,
    w: part === "post" ? WIDTH : COLUMNS * WIDTH,
    h: part === "grid" ? heightOf(value) : TILE,
  });
}

function fill(layer: PhotoLayer, box: Rect): void {
  Object.assign(layer, box, { rot: 0, frame: "none", shadow: false, zoom: 1, fit: undefined });
  refocus(layer);
  commit();
}

/* Slides */

/** Film strips and strings run on over many slides. They get longer and shorter with the carousel. */
const isLong = (layer: Layer) =>
  layer.type === "mark" && ["string", "filmstrip"].includes(layer.mark) && layer.w > WIDTH;

export function addSlide(after: number): void {
  const value = doc.value!;

  if (value.slides >= MAX_SLIDES) {
    say(`Instagram takes ${MAX_SLIDES} slides at most.`);

    return;
  }

  let edge = (after + 1) * WIDTH;
  // A photo over whole slides is not torn apart, so the new slide comes after it.
  const isInPhoto = () =>
    value.layers.some(
      ({ type, x, w }) => type === "photo" && w > WIDTH * 1.5 && x < edge - 10 && x + w > edge + 10,
    );

  while (isInPhoto()) {
    edge += WIDTH;
  }

  if (edge > (after + 1) * WIDTH) {
    say("A photo runs over this fold, so the new slide is behind the photo.");
  }

  value.slides++;

  for (const layer of value.layers) {
    if (isLong(layer) && layer.x < edge && layer.x + layer.w > edge) {
      layer.w += WIDTH;
    } else if (middleOf(layer) >= edge) {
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

  const [from, to] = [slide * WIDTH, (slide + 1) * WIDTH];
  // Only what is mostly on this slide goes with it. A photo over two slides keeps its other half.
  value.layers = value.layers.filter(({ x, w }) => {
    const inside = Math.min(x + w, to) - Math.max(x, from);

    return inside < w * 0.6;
  });

  for (const layer of value.layers) {
    if (isLong(layer) && layer.x <= from && layer.x + layer.w >= to) {
      layer.w -= WIDTH;
    } else if (middleOf(layer) >= to) {
      layer.x -= WIDTH;
    }
  }

  value.slides--;
  reconcileExifStamps(value);
  selectedId.value = undefined;
  commit();
}
