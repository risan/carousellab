import { expect, test } from "vitest";
import { wrap } from "../../src/lib/text";

/** Every character is 10 wide. */
const measure = (text: string) => text.length * 10;

test("lines break between words, and inside of words that are too long", () => {
  expect(wrap("one two three", 70, measure)).toEqual({ lines: ["one two", "three"], fits: true });
  expect(wrap("a wonderful day", 50, measure)).toEqual({
    lines: ["a", "wonde", "rful", "day"],
    fits: false,
  });
});

test("one letter wider than its box does not fit, and accents stay on their letter", () => {
  expect(wrap("W", 5, measure)).toEqual({ lines: ["W"], fits: false });
  expect(wrap("e\u0301e\u0301", 20, measure).lines).toEqual(["e\u0301", "e\u0301"]);
});
