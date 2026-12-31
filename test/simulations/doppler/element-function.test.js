import { describe, it, expect, beforeEach } from "vitest";
import {
  onSpeedInput,
  onSpeedChange
} from "../../../vite/simulations/doppler/ts/element-function.js";
import { state } from "../../../vite/simulations/doppler/ts/state.js";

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

beforeEach(() => {
  state.speedValue = 340;
});

describe("onSpeedInput", () => {
  it("範囲内の値を反映する", () => {
    onSpeedInput(mockInput("500"));
    expect(state.speedValue).toBe(500);
  });

  it.each(["", "-1", "1200"])(
    "入力途中の無効な値 '%s' は反映せず、入力欄も変えない",
    (value) => {
      const input = mockInput(value);
      onSpeedInput(input);
      expect(state.speedValue).toBe(340);
      expect(input.value()).toBe(value);
    }
  );
});

describe("onSpeedChange", () => {
  it.each([
    ["", 0],
    ["-1", 0],
    ["1200", 1000]
  ])("確定した値 '%s' は %s に補正する", (value, expected) => {
    const input = mockInput(value);
    onSpeedChange(input);
    expect(state.speedValue).toBe(expected);
    expect(input.value()).toBe(String(expected));
  });
});
