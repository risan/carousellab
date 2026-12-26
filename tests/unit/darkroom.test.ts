import { expect, test, vi } from "vitest";
import { Darkroom } from "../../src/lib/darkroom";

const waiting: (() => void)[] = [];
vi.mock("@risan/filmlab", () => ({
  develop: () => new Promise<void>((done) => waiting.push(done)),
}));
vi.stubGlobal("createImageBitmap", async () => ({ close: () => {} }));
vi.mock("../../src/lib/photos", () => ({ decode: async () => ({ close: () => {} }) }));

test("a slider can go back to a setting that is still being developed", async () => {
  const darkroom = new Darkroom(
    () => new Blob(),
    () => {},
  );
  const look = (strength: number) => ({ strength, grain: 0 });
  const ask = (strength: number) => darkroom.get("a1", "gold", look(strength));
  ask(10);
  await vi.waitFor(() => expect(waiting).toHaveLength(1));
  ask(20);
  ask(10);

  // The first one ends, then whatever waits behind it.
  for (let i = 0; i < 2; i++) {
    waiting.shift()?.();
    await new Promise((done) => setTimeout(done, 20));
    ask(10);
  }

  expect(darkroom.ready("a1", "gold", look(10))).toBeDefined();
  expect(darkroom.progress.waiting).toBe(0);
  expect(darkroom.ready("a1", "gold", look(20))).toBeDefined();
});
