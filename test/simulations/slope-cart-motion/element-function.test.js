import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  applySettings,
  onAngleChange,
  onPlayPause
} from "../../../vite/simulations/slope-cart-motion/ts/element-function.js";
import { state } from "../../../vite/simulations/slope-cart-motion/ts/state.js";

const s = /** @type {any} */ (state);

/** html() / show() / hide() を持つ操作部品のモック */
function mockButton() {
  return { html: vi.fn(), show: vi.fn(), hide: vi.fn() };
}

/**
 * value() で値を返す入力欄のモック
 * @param {string} value - 入力値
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
  s.cart = { isAtBottom: false, reset: vi.fn(), setAngle: vi.fn() };
  s.playPauseButton = mockButton();
  s.intervalInput = mockInput("0.2");
  s.slopeDeg = 20;
  s.isPlaying = false;
  s.tapeMarks = [1];
});

describe("applySettings", () => {
  it.each(["0", "30"])("範囲内の角度 %s° と記録間隔を反映する", (angle) => {
    s.angleInput = mockInput(angle);
    applySettings();
    expect(state.slopeDeg).toBe(Number(angle));
    expect(s.cart.setAngle).toHaveBeenCalledWith(Number(angle));
    expect(state.recInterval).toBe(0.2);
    expect(state.tapeMarks).toEqual([]);
  });
});

describe("onAngleChange", () => {
  it.each([
    ["-1", 0],
    ["31", 30],
    ["1000", 30],
    ["", 0],
    ["abc", 0],
    ["12.7", 12],
    ["30", 30]
  ])("角度 '%s' は %s° に補正して入力欄へ反映する", (input, expected) => {
    s.angleInput = mockInput(input);
    expect(onAngleChange()).toBe(expected);
    expect(s.angleInput.value()).toBe(String(expected));
  });
});

describe("onPlayPause", () => {
  it("下端に着いた後は、最初から再生する", () => {
    s.cart.isAtBottom = true;
    onPlayPause();
    expect(s.cart.reset).toHaveBeenCalledOnce();
    expect(state.isPlaying).toBe(true);
    expect(state.tapeMarks).toEqual([]);
  });
});
