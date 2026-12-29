import { openDB, type DBSchema } from "idb";
import type { Photo } from "./photos";
import { newId } from "./random";
import type { Doc, PhotoMeta } from "./types";

export interface Project {
  id: string;
  doc: Doc;
  /** Changes with every save. Whoever does not know the newest one has an old version of the project. */
  stamp: string;
  /** A JPEG. */
  cover?: ArrayBuffer;
}

/** Pictures are stored as plain bytes, because Safari often fails to store a blob. */
interface StoredPhoto {
  id: string;
  project: string;
  meta: PhotoMeta;
  type: string;
  photo: ArrayBuffer;
  thumb: ArrayBuffer;
}

interface Schema extends DBSchema {
  projects: { key: string; value: Project };
  photos: { key: string; value: StoredPhoto; indexes: { project: string } };
}

/** Another tab has changed or deleted the project. */
export class ConflictError extends Error {}

const open = () =>
  openDB<Schema>("carousel-lab", 1, {
    upgrade(db) {
      db.createObjectStore("projects", { keyPath: "id" });
      db.createObjectStore("photos", { keyPath: "id" }).createIndex("project", "project");
    },
    // Close cleanly if a future tab opens a higher DB version.
    blocking() {
      connection?.then((database) => database.close()).catch(() => {});
      connection = undefined;
    },
    // Safari sometimes closes it while the page is in the background.
    terminated: () => (connection = undefined),
  });

let connection: ReturnType<typeof open> | undefined;

async function db() {
  connection ??= open();

  try {
    return await connection;
  } catch (error) {
    // So the next try can work.
    connection = undefined;

    throw error;
  }
}

export async function listProjects(): Promise<Project[]> {
  const transaction = (await db()).transaction(["projects", "photos"], "readwrite");
  const all = await transaction.objectStore("projects").getAll();
  const ids = new Set(all.map(({ id }) => id));

  // Photos come before their project, so a page that was closed in between leaves some behind.
  for await (const cursor of transaction.objectStore("photos").index("project").iterate()) {
    if (!ids.has(cursor.key)) {
      await cursor.delete();
    }
  }

  await transaction.done;

  return all.toSorted((a, b) => b.doc.updated - a.doc.updated);
}

/**
 * Saves a project when all of its photos are stored. Returns the new stamp, or the photos that are missing. Checks and
 * writes are one transaction, so nothing changes when another tab was faster.
 */
async function writeProject(
  doc: Doc,
  photos: ReadonlyMap<string, Photo>,
  known?: string,
): Promise<string | Photo[]> {
  const transaction = (await db()).transaction(["projects", "photos"], "readwrite");
  // A failed write also ends the transaction, and that is reported below.
  const { done } = transaction;
  done.catch(() => {});
  const stored = transaction.objectStore("photos");
  const [before, keys] = await Promise.all([
    transaction.objectStore("projects").get(doc.id),
    stored.index("project").getAllKeys(doc.id),
  ]);

  if (before?.stamp !== known) {
    throw new ConflictError("The project was changed in another tab.");
  }

  const missing = doc.photos.flatMap((id) => (keys.includes(id) ? [] : (photos.get(id) ?? [])));

  if (missing.length > 0) {
    return missing;
  }

  const stamp = newId();
  await Promise.all([
    transaction.objectStore("projects").put({ ...before, id: doc.id, doc, stamp }),
    // Undo can bring a photo back. The open project still has it, so then it is stored again.
    ...keys.filter((id) => !doc.photos.includes(id)).map((id) => stored.delete(id)),
  ]);
  await done;

  return stamp;
}

/** `known` is the stamp of the version that was changed, and is missing for a new project. Returns the new stamp. */
export async function saveProject(
  doc: Doc,
  photos: ReadonlyMap<string, Photo>,
  known?: string,
): Promise<string> {
  for (;;) {
    const result = await writeProject(doc, photos, known);

    if (typeof result === "string") {
      return result;
    }

    // One at a time, because all of them need much memory.
    for (const { meta, blob, thumb } of result) {
      const photo = await blob.arrayBuffer();
      const small = await thumb.arrayBuffer();
      await (
        await db()
      ).put("photos", {
        id: meta.id,
        project: doc.id,
        meta,
        type: blob.type,
        photo,
        thumb: small,
      });
    }
  }
}

/** The picture for the list of projects. It is not worth a problem, so a newer version of the project wins. */
export async function saveCover(id: string, stamp: string, picture: Blob): Promise<void> {
  const cover = await picture.arrayBuffer();
  const transaction = (await db()).transaction("projects", "readwrite");
  const project = await transaction.store.get(id);

  if (project?.stamp === stamp) {
    await transaction.store.put({ ...project, cover });
  }

  await transaction.done;
}

/** The newest version of a project with its photos. Photos that it no longer uses are deleted. */
export async function loadProject(
  id: string,
): Promise<{ project: Project; photos: Photo[] } | undefined> {
  const transaction = (await db()).transaction(["projects", "photos"], "readwrite");
  const project = await transaction.objectStore("projects").get(id);
  const photos: Photo[] = [];

  // One at a time, because each one is large.
  for await (const cursor of transaction.objectStore("photos").index("project").iterate(id)) {
    const { meta, type, photo, thumb } = cursor.value;

    if (project?.doc.photos.includes(meta.id)) {
      const blob = new Blob([photo], { type });
      photos.push({ meta, blob, thumb: new Blob([thumb], { type: "image/jpeg" }) });
    } else {
      await cursor.delete();
    }
  }

  await transaction.done;

  return project && { project, photos };
}

/** The project and its photos go together, so no photo stays behind without a project. */
export async function deleteProject(id: string): Promise<void> {
  const transaction = (await db()).transaction(["projects", "photos"], "readwrite");
  const photos = transaction.objectStore("photos");
  const keys = await photos.index("project").getAllKeys(id);
  await Promise.all([
    transaction.objectStore("projects").delete(id),
    ...keys.map((key) => photos.delete(key)),
    transaction.done,
  ]);
}
