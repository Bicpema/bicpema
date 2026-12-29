import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onHeightChange,
  onHeightInput,
  onInitialVelocityChange,
  onInitialVelocityInput,
  onPlayPause
} from "../../../vite/simulations/vertical-throw-down/ts/element-function.js";
import { state } from "../../../vite/simulations/vertical-throw-down/ts/state.js";

/**
 * p5.Element の value()/html() を模した最小限のモック
 * @param {number|string} initial - 初期値
 */
function mockElement(initial) {
  let value = initial;
  return {
    /** @param {number|string} [next] */
    value: (next) => {
      if (next !== undefined) value = next;
      return value;
    },
    /** @param {string} text */
    html: (text) => {
      value = text;
    }
  };
}

const s = /** @type {any} */ (state);

beforeEach(() => {
  s.heightInput = mockElement(50);
  s.initialVelocityInput = mockElement(10);
  s.playPauseButton = mockElement("");
  s.graph = { reset: vi.fn() };
  s.ball = {
    isMoving: false,
    height: 30,
    time: 0,
    reset: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  };
});

describe("onHeightChange", () => {
  it.each([
    [9, 10],
    ["", 10],
    [101, 100]
  ])("%s は %s に補正する", (input, expected) => {
    s.heightInput.value(input);
    onHeightChange();
    expect(s.heightInput.value()).toBe(expected);
  });

  it("運動中はボールをリセットしない", () => {
    s.ball.isMoving = true;
    onHeightChange();
    expect(s.ball.reset).not.toHaveBeenCalled();
  });
});

describe("onHeightInput", () => {
  it.each(["", "9", "101"])(
    "入力途中の範囲外の値 '%s' は書き換えず反映しない",
    (input) => {
      s.heightInput.value(input);
      onHeightInput();
      expect(s.heightInput.value()).toBe(input);
      expect(s.ball.reset).not.toHaveBeenCalled();
    }
  );

  it.each(["10", "100"])("範囲の端の値 %s は反映する", (input) => {
    s.heightInput.value(input);
    onHeightInput();
    expect(s.ball.reset).toHaveBeenCalledOnce();
  });
});

describe("onInitialVelocityChange", () => {
  it.each([
    [0, 1],
    ["", 1],
    [31, 30]
  ])("%s は %s に補正する", (input, expected) => {
    s.initialVelocityInput.value(input);
    onInitialVelocityChange();
    expect(s.initialVelocityInput.value()).toBe(expected);
  });

  it("運動中はボールをリセットしない", () => {
    s.ball.isMoving = true;
    onInitialVelocityChange();
    expect(s.ball.reset).not.toHaveBeenCalled();
  });
});

describe("onInitialVelocityInput", () => {
  it.each(["", "0", "31"])(
    "入力途中の範囲外の値 '%s' は書き換えず反映しない",
    (input) => {
      s.initialVelocityInput.value(input);
      onInitialVelocityInput();
      expect(s.initialVelocityInput.value()).toBe(input);
      expect(s.ball.reset).not.toHaveBeenCalled();
    }
  );

  it.each(["1", "30"])("範囲の端の値 %s は反映する", (input) => {
    s.initialVelocityInput.value(input);
    onInitialVelocityInput();
    expect(s.ball.reset).toHaveBeenCalledOnce();
  });
});

describe("onPlayPause", () => {
  it("着地後は入力欄の値でリセットしてから再スタートする", () => {
    s.ball.height = 1;
    onPlayPause();
    expect(s.ball.reset).toHaveBeenCalledWith(50, 10);
    expect(s.ball.start).toHaveBeenCalledOnce();
  });
});
