import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onMassChange,
  onMassInput,
  onClearMax
} from "../../../vite/simulations/force-and-acceleration/ts/element-function.js";
import { state } from "../../../vite/simulations/force-and-acceleration/ts/state.js";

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
  s.massInput = mockElement(1);
  s.cart = {
    mass: 1,
    maxForce: 8,
    maxAcceleration: 4,
    massAtMaxForce: 2,
    massAtMaxAcceleration: 2,
    reset: vi.fn()
  };
});

describe("onMassChange", () => {
  it.each([
    [0.4, 0.5],
    ["", 0.5],
    [6, 5]
  ])("%s は %s に補正して台車に反映する", (input, expected) => {
    s.massInput.value(input);
    onMassChange();
    expect(s.massInput.value()).toBe(expected);
    expect(s.cart.mass).toBe(expected);
    expect(s.cart.reset).toHaveBeenCalledOnce();
  });
});

describe("onMassInput", () => {
  it.each(["", "0", "6"])(
    "入力途中の範囲外の値 '%s' は書き換えず反映しない",
    (input) => {
      s.massInput.value(input);
      onMassInput();
      expect(s.massInput.value()).toBe(input);
      expect(s.cart.reset).not.toHaveBeenCalled();
    }
  );

  it("範囲内の値は台車に反映する", () => {
    s.massInput.value("2.5");
    onMassInput();
    expect(s.cart.mass).toBe(2.5);
  });
});

describe("onClearMax", () => {
  it("最大値を0にし、記録する質量を現在の質量にする", () => {
    onClearMax();
    expect(s.cart).toMatchObject({
      maxForce: 0,
      maxAcceleration: 0,
      massAtMaxForce: 1,
      massAtMaxAcceleration: 1
    });
  });
});
