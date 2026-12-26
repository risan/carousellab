import { reactive } from "vue";
import { decode } from "./photos";
import type { Picture } from "./render";
import type { FilmChoice } from "./types";

type Look = Pick<FilmChoice, "strength" | "grain">;

/** Enough for a sharp preview, and small enough for a phone with many photos. */
export const PREVIEW = 1400;
/** How many pictures stay in memory. Each one is about 5 MB. */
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

  private want(photo: string, film: string, look: Look, key: string): void {
    const blob = this.blobOf(photo);

    if (!blob || this.jobs.has(key) || this.broken.has(key)) {
      return;
    }

    // While a slider moves, only the last position counts.
    if (film) {
      for (const [other] of this.jobs) {
        if (other !== key && other.startsWith(`${photo}|${film}|`)) {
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
          this.pictures.set(key, picture);
          this.tidy();
          this.onPicture();
        } catch (error) {
          console.error(error);
          this.broken.add(key);
          this.progress.failed ||= Boolean(film);
        }
      },
    });
    this.count();
    queueMicrotask(() => this.work());
  }

  private started = new Set<string>();

  private work(): void {
    for (const [key, job] of this.jobs) {
      const lane = job.film ? "film" : "plain";

      // The graphics card develops one photo at a time.
      if (this.started.has(key) || this.running[lane] >= (job.film ? 1 : 3)) {
        continue;
      }

      this.started.add(key);
      this.running[lane]++;
      void job.run().finally(() => {
        this.running[lane]--;
        this.started.delete(key);
        this.jobs.delete(key);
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

  /** Forgets everything of the project that was open. */
  clear(): void {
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
