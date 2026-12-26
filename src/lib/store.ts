import { openDB, type DBSchema } from "idb";
import type { Photo } from "./photos";
import type { Doc } from "./types";

interface Schema extends DBSchema {
  projects: { key: string; value: { id: string; doc: Doc; cover?: Blob } };
  photos: {
    key: string;
    value: Photo & { id: string; project: string };
    indexes: { project: string };
  };
}

export type Project = Schema["projects"]["value"];

const open = () =>
  openDB<Schema>("longfold", 1, {
    upgrade(db) {
      db.createObjectStore("projects", { keyPath: "id" });
      db.createObjectStore("photos", { keyPath: "id" }).createIndex("project", "project");
    },
  });

let connection: ReturnType<typeof open> | undefined;
const db = () => (connection ??= open());

export async function listProjects(): Promise<Project[]> {
  const all = await (await db()).getAll("projects");

  return all.toSorted((a, b) => b.doc.updated - a.doc.updated);
}

export async function saveProject(doc: Doc, cover?: Blob): Promise<void> {
  await (await db()).put("projects", { id: doc.id, doc, ...(cover && { cover }) });
}

export async function savePhotos(project: string, photos: Photo[]): Promise<void> {
  const transaction = (await db()).transaction("photos", "readwrite");
  await Promise.all([
    ...photos.map((photo) => transaction.store.put({ ...photo, id: photo.meta.id, project })),
    transaction.done,
  ]);
}

export async function loadPhotos(project: string): Promise<Photo[]> {
  return (await db()).getAllFromIndex("photos", "project", project);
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
