import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  onReset,
  onPlayPause,
  onToggleGraph
} from "../../../vite/simulations/uniformly-accelerated-linear-motion/ts/element-function.js";
import { state } from "../../../vite/simulations/uniformly-accelerated-linear-motion/ts/state.js";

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
  s.initialVelocityInput = mockElement(0);
  s.accelerationInput = mockElement(2);
  s.playPauseButton = mockElement("");
  s.graphToggleButton = mockElement("");
  s.graph = { reset: vi.fn(), updateGraph: vi.fn() };
  s.car = { isMoving: false, reset: vi.fn(), start: vi.fn(), stop: vi.fn() };
  s.graphVisible = false;
  vi.stubGlobal("document", { getElementById: () => null });
});

describe("onReset", () => {
  it.each([
    ["", "", 0, 0],
    ["-1", "99", 0, 10],
    ["99", "-1", 20, 0],
    ["5", "3", 5, 3]
  ])("初速度'%s'・加速度'%s'は %s・%s でリセットする", (v0, a, ev0, ea) => {
    s.initialVelocityInput.value(v0);
    s.accelerationInput.value(a);
    onReset();
    expect(s.car.reset).toHaveBeenCalledWith(ev0, ea);
    expect(Number(s.initialVelocityInput.value())).toBe(ev0);
    expect(Number(s.accelerationInput.value())).toBe(ea);
  });
});

describe("onPlayPause", () => {
  it("停止中は開始し、運動中は停止する", () => {
    onPlayPause();
    expect(s.car.start).toHaveBeenCalledOnce();
    s.car.isMoving = true;
    onPlayPause();
    expect(s.car.stop).toHaveBeenCalledOnce();
  });
});

describe("onToggleGraph", () => {
  it("表示するときだけグラフを更新する", () => {
    onToggleGraph();
    onToggleGraph();
    expect(s.graph.updateGraph).toHaveBeenCalledOnce();
    expect(state.graphVisible).toBe(false);
  });
});
