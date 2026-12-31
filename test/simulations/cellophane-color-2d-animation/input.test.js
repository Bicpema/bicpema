import { describe, it, expect } from "vitest";
import {
  readValue,
  normalizeValue
} from "../../../vite/simulations/cellophane-color-2d-animation/ts/input.js";
import {
  SHEET_COUNT_RANGE,
  ROTATE_ANGLE_RANGE,
  OPD_RANGE
} from "../../../vite/simulations/cellophane-color-2d-animation/ts/constants.js";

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

describe("normalizeValue", () => {
  it.each([
    ["枚数", SHEET_COUNT_RANGE, "", 1],
    ["枚数", SHEET_COUNT_RANGE, "0", 1],
    ["枚数", SHEET_COUNT_RANGE, "-3", 1],
    ["枚数", SHEET_COUNT_RANGE, "2.7", 2],
    ["枚数", SHEET_COUNT_RANGE, "100000", 100],
    ["回転角", ROTATE_ANGLE_RANGE, "", 0],
    ["回転角", ROTATE_ANGLE_RANGE, "400", 360],
    ["回転角", ROTATE_ANGLE_RANGE, "22.5", 22.5],
    ["光路差", OPD_RANGE, "", 0],
    ["光路差", OPD_RANGE, "-1", 0],
    ["光路差", OPD_RANGE, "9999", 2000]
  ])(
    "%sの確定値「%s」を補正して入力欄へ反映する",
    (_name, range, value, expected) => {
      const input = mockInput(value);
      expect(normalizeValue(input, range)).toBe(expected);
      expect(Number(input.value())).toBe(expected);
    }
  );
});

describe("readValue", () => {
  it.each(["", "0", "1.5", "101"])(
    "無効な枚数「%s」は使わず、入力欄も変えない",
    (value) => {
      const input = mockInput(value);
      expect(readValue(input, SHEET_COUNT_RANGE)).toBe(1);
      expect(input.value()).toBe(value);
    }
  );

  it("入力途中の無効な値の間は、直前の有効な値を使う", () => {
    const input = mockInput("120");
    expect(readValue(input, OPD_RANGE)).toBe(120);
    input.value("");
    expect(readValue(input, OPD_RANGE)).toBe(120);
    input.value("-5");
    expect(readValue(input, OPD_RANGE)).toBe(120);
  });
});
