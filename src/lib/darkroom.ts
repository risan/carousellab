import { reactive } from "vue";
import { decode } from "./photos";
import type { Picture } from "./render";
import type { FilmChoice } from "./types";

type Look = Pick<FilmChoice, "strength" | "grain">;

/** The long side of pictures for the screen. Phones have small screens, and little memory for a page. */
export const PREVIEW = globalThis.matchMedia?.("(pointer: coarse)").matches ? 1000 : 1400;
/** How many pictures stay in memory. Each one is 3 to 6 MB. */
const KEPT = 70;

const keyOf = (photo: string, film: string, { strength, grain }: Look) =>
  film ? `${photo}|${film}|${strength}|${grain}` : photo;

/** Each photo has its own pattern of grain, and always the same one. */
const seedOf = (photo: string) => Number.parseInt(photo.slice(0, 6), 16) || 1;

export async function developPhoto(
  blob: Blob,
  photo: string,
  film: string,
  { strength, grain }: Look,
  longSide: number,
): Promise<ImageBitmap> {
  const { develop } = await import("@risan/filmlab");
  const developed = await develop(
    blob,
    { film, strength, grain },
    { longSide: Math.max(1, Math.round(longSide)), quality: 95, seed: seedOf(photo) },
  );

  return createImageBitmap(developed);
}

/** Holds the pictures for the screen, and makes the ones that are missing. */
export class Darkroom {
  /** For the small message about how far it is. */
  readonly progress = reactive({ waiting: 0, failed: false });
  private readonly pictures = new Map<string, ImageBitmap>();
  private readonly jobs = new Map<string, { run: () => Promise<void>; film: boolean }>();
  private readonly broken = new Set<string>();
  private readonly running = { film: 0, plain: 0 };

  constructor(
    private readonly blobOf: (photo: string) => Blob | undefined,
    private readonly onPicture: () => void,
  ) {}

  /** The picture, but only when it is finished. */
  ready(photo: string, film: string, look: Look): Picture | undefined {
    return this.pictures.get(keyOf(photo, film, look));
  }

  /** The picture on film, or the plain photo while the film is not ready. */
  get(photo: string, film: string, look: Look): Picture | undefined {
    const key = keyOf(photo, film, look);
    const picture = this.pictures.get(key);

    if (picture) {
      // Moves it to the end, so the ones that were not used for the longest time go first.
      this.pictures.delete(key);
      this.pictures.set(key, picture);

      return picture;
    }

    this.want(photo, film, look, key);

    if (!film) {
      return undefined;
    }

    // The same film with an older setting is closer to the result than the plain photo.
    for (const [other, near] of this.pictures) {
      if (other.startsWith(`${photo}|${film}|`)) {
        return near;
      }
    }

    return this.get(photo, "", look);
  }

  private want(photo: string, film: string, { strength, grain }: Look, key: string): void {
    const blob = this.blobOf(photo);

    if (!blob || this.jobs.has(key) || this.broken.has(key)) {
      return;
    }

    // The settings can change before this job has its turn, but its name stays.
    const look = { strength, grain };
    const { round } = this;

    // While a slider moves, only the last position counts.
    if (film) {
      for (const [other] of this.jobs) {
        // One that has started stays, or its name could never be used again.
        if (!this.started.has(other) && other.startsWith(`${photo}|${film}|`)) {
          this.jobs.delete(other);
        }
      }
    }

    this.jobs.set(key, {
      film: Boolean(film),
      run: async () => {
        try {
          const picture = film
            ? await developPhoto(blob, photo, film, look, PREVIEW)
            : await decode(blob, PREVIEW);

          if (round !== this.round) {
            picture.close();

            return;
          }

          this.pictures.set(key, picture);
          this.tidy();
          this.onPicture();
        } catch (error) {
          console.error(error);

          if (round === this.round) {
            this.broken.add(key);
            this.progress.failed ||= Boolean(film);
          }
        }
      },
    });
    this.count();
    queueMicrotask(() => this.work());
  }

  private readonly started = new Set<string>();
  /** Goes up with every project, so work for the one before is thrown away. */
  private round = 0;

  private work(): void {
    for (const [key, job] of this.jobs) {
      const lane = job.film ? "film" : "plain";

      // The graphics card develops one photo at a time.
      if (this.started.has(key) || this.running[lane] >= (job.film ? 1 : 2)) {
        continue;
      }

      this.started.add(key);
      this.running[lane]++;
      void job.run().finally(() => {
        this.running[lane]--;

        // Another project can have work with the same name by now.
        if (this.jobs.get(key) === job) {
          this.started.delete(key);
          this.jobs.delete(key);
        }

        this.count();
        this.work();
      });
    }
  }

  private count(): void {
    this.progress.waiting = [...this.jobs.values()].filter(({ film }) => film).length;
  }

  private tidy(): void {
    for (const [key, picture] of this.pictures) {
      if (this.pictures.size <= KEPT) {
        break;
      }

      this.pictures.delete(key);
      picture.close();
    }
  }

  /** Drops the work that did not start, for when another film was chosen. What is still needed is asked for again. */
  skipWaiting(): void {
    for (const key of this.jobs.keys()) {
      if (!this.started.has(key)) {
        this.jobs.delete(key);
      }
    }

    this.count();
    this.onPicture();
  }

  /** Forgets everything of the project that was open. */
  clear(): void {
    this.round++;
    this.started.clear();

    for (const picture of this.pictures.values()) {
      picture.close();
    }

    this.pictures.clear();
    this.jobs.clear();
    this.broken.clear();
    this.progress.failed = false;
    this.count();
  }
}
