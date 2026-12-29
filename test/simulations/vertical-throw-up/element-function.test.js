import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onVelocityChange,
  onVelocityInput,
  onPlayPause
} from "../../../vite/simulations/vertical-throw-up/ts/element-function.js";
import { state } from "../../../vite/simulations/vertical-throw-up/ts/state.js";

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
  s.velocityInput = mockElement(30);
  s.playPauseButton = mockElement("");
  s.ball = {
    isMoving: false,
    height: 30,
    time: 0,
    reset: vi.fn(),
    start: vi.fn(),
    stop: vi.fn()
  };
});

describe("onVelocityChange", () => {
  it.each([
    [4, 5],
    ["", 5],
    [51, 50]
  ])("%s は %s に補正する", (input, expected) => {
    s.velocityInput.value(input);
    onVelocityChange();
    expect(s.velocityInput.value()).toBe(expected);
  });

  it("運動中はボールをリセットしない", () => {
    s.ball.isMoving = true;
    onVelocityChange();
    expect(s.ball.reset).not.toHaveBeenCalled();
  });
});

describe("onVelocityInput", () => {
  it.each(["", "4", "51"])(
    "入力途中の範囲外の値 '%s' は書き換えず反映しない",
    (input) => {
      s.velocityInput.value(input);
      onVelocityInput();
      expect(s.velocityInput.value()).toBe(input);
      expect(s.ball.reset).not.toHaveBeenCalled();
    }
  );

  it.each(["5", "50"])("範囲の端の値 %s は反映する", (input) => {
    s.velocityInput.value(input);
    onVelocityInput();
    expect(s.ball.reset).toHaveBeenCalledOnce();
  });
});

describe("onPlayPause", () => {
  it("着地後は入力欄の値でリセットしてから再スタートする", () => {
    s.ball.height = 0;
    s.ball.time = 2;
    onPlayPause();
    expect(s.ball.reset).toHaveBeenCalledWith(30);
    expect(s.ball.start).toHaveBeenCalledOnce();
  });
});
