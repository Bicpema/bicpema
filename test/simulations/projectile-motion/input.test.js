import { describe, it, expect } from "vitest";
import {
  readValidValue,
  normalizeValue
} from "../../../vite/simulations/projectile-motion/ts/input.js";
import {
  SPEED_RANGE,
  ANGLE_RANGE,
  WEIGHT_RANGE,
  HEIGHT_RANGE,
  DRAG_RANGE
} from "../../../vite/simulations/projectile-motion/ts/constants.js";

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
  ["SPEED_RANGE", SPEED_RANGE, 0, 200],
  ["ANGLE_RANGE", ANGLE_RANGE, 0, 90],
  ["WEIGHT_RANGE", WEIGHT_RANGE, 0.1, 1000],
  ["HEIGHT_RANGE", HEIGHT_RANGE, 0, 1000],
  ["DRAG_RANGE", DRAG_RANGE, 0, 100]
])("%s", (_name, range, min, max) => {
  const fallback = range.fallback ?? min;

  it.each([
    ["", fallback],
    ["abc", fallback],
    [String(min - 1), min],
    [String(max + 1), max],
    [String(max), max]
  ])("確定した値 '%s' を %s に補正して入力欄へ反映する", (value, expected) => {
    const input = mockInput(value);
    expect(normalizeValue(input, range)).toBe(expected);
    expect(input.value()).toBe(String(expected));
  });

  it.each(["", "abc", String(min - 1), String(max + 1)])(
    "入力途中の無効な値 '%s' は反映せず、入力欄も変えない",
    (value) => {
      const input = mockInput(value);
      expect(readValidValue(input, range)).toBeNull();
      expect(input.value()).toBe(value);
    }
  );

  it("範囲内の値は入力途中でも反映する", () => {
    expect(readValidValue(mockInput(String(max)), range)).toBe(max);
  });
});
