import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/wave-reflection/ts/logic.js";
import { state } from "../../../vite/simulations/wave-reflection/ts/state.js";

const s = /** @type {any} */ (state);

/**
 * 指定した値以外の呼び出しを何もしない関数にしたp5のモック
 * @param {Record<string, any>} values - 使う値と関数
 */
function mockP(values) {
  return /** @type {any} */ (
    new Proxy(values, {
      get: (target, key) =>
        key in target ? target[String(key)] : () => undefined
    })
  );
}

const stroke = vi.fn();
const p = mockP({
  width: 1000,
  TWO_PI: Math.PI * 2,
  color: () => null,
  height: 500,
  stroke,
  min: Math.min,
  max: Math.max,
  drawingContext: { setLineDash: () => undefined }
});

/**
 * 反射波の色（赤）で描いたかを返す。
 */
function drewReflected() {
  return stroke.mock.calls.some(([r, g, b]) => r === 255 && g === 0 && b === 0);
}

beforeEach(() => {
  stroke.mockClear();
  Object.assign(s, {
    reflectX: 600,
    A: 50,
    k: 0.05,
    omega: 1,
    t: 0,
    mode: "free",
    isPlaying: false
  });
});

describe("反射波の表示", () => {
  it("波の先端が壁に届く前は反射波を描かない", () => {
    s.front = 600;
    drawSimulation(p);
    expect(drewReflected()).toBe(false);
  });

  it("壁に届いた後は反射波を描く", () => {
    s.front = 700;
    drawSimulation(p);
    expect(drewReflected()).toBe(true);
  });
});
