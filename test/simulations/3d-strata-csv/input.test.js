import { describe, it, expect } from "vitest";
import {
  readValue,
  normalizeValue,
  normalizeOrderedPair
} from "../../../vite/simulations/3d-strata-csv/ts/input.js";
import {
  COORDINATE_RANGE,
  WIDTH_RANGE,
  DEPTH_RANGE
} from "../../../vite/simulations/3d-strata-csv/ts/constants.js";

/**
 * value() で値を読み書きする入力欄のモック
 * @param {string} value - 入力値
 * @returns {any} 入力欄のモック
 */
function mockInput(value) {
  let current = value;
  return {
    value: (/** @type {string | number | undefined} */ next) => {
      if (next !== undefined) current = String(next);
      return current;
    }
  };
}

describe.each([
  ["COORDINATE_RANGE", COORDINATE_RANGE],
  ["WIDTH_RANGE", WIDTH_RANGE],
  ["DEPTH_RANGE", DEPTH_RANGE]
])("%s", (_name, range) => {
  const fallback = range.fallback ?? range.min;

  it.each([
    ["", fallback],
    ["abc", fallback],
    [String(range.min - 1), range.min],
    [String(range.max + 1), range.max]
  ])("確定した値「%s」を%sに補正して入力欄へ反映する", (value, expected) => {
    const input = mockInput(value);
    expect(normalizeValue(input, range)).toBe(expected);
    expect(Number(input.value())).toBe(expected);
  });

  it("入力途中の無効な値の間は、直前の有効な値を使う", () => {
    const input = mockInput(String(range.max));
    expect(readValue(input, range)).toBe(range.max);
    input.value("");
    expect(readValue(input, range)).toBe(range.max);
    input.value(String(range.max + 1));
    expect(readValue(input, range)).toBe(range.max);
  });
});

describe("normalizeOrderedPair", () => {
  it.each([
    ["lower", "8", "3", 0, "8", "8"],
    ["upper", "8", "3", 0, "3", "3"],
    ["lower", "3", "8", 0, "3", "8"],
    ["lower", "5", "5", 1, "5", "6"],
    ["upper", "5", "5", 1, "4", "5"],
    ["lower", "10000", "0", 1, "9999", "10000"],
    ["upper", "0", "-10000", 1, "-10000", "-9999"]
  ])(
    "%s側を編集して下限%s・上限%s（差%s）なら、%sと%sに補正する",
    (edited, lower, upper, gap, expectedLower, expectedUpper) => {
      const lowerInput = mockInput(lower);
      const upperInput = mockInput(upper);
      normalizeOrderedPair(
        lowerInput,
        upperInput,
        /** @type {"lower" | "upper"} */ (edited),
        DEPTH_RANGE,
        gap
      );
      expect([lowerInput.value(), upperInput.value()]).toEqual([
        expectedLower,
        expectedUpper
      ]);
    }
  );
});
