import { describe, expect, it } from "vitest";
import { displacementToColor } from "../../../vite/simulations/wave-superposition/ts/draw.js";
import { calculateLayout } from "../../../vite/simulations/wave-superposition/ts/graph.js";

describe("calculateLayout", () => {
  it("横長の画面では、水面の右に数値とグラフを置く", () => {
    expect(calculateLayout(1200, 675)).toEqual({
      waterWidth: 600,
      panel: { x: 600, y: 0, width: 400, height: 562.5 }
    });
  });

  it("縦長の画面では、水面を幅いっぱいにして、その下に置く", () => {
    const { waterWidth, panel } = calculateLayout(400, 785);
    expect(waterWidth).toBe(1000);
    expect(panel.y).toBe(562.5);
    // 下端は、再生操作ボタンのための60pxを空ける
    expect((panel.y + panel.height) * 0.4).toBeCloseTo(725);
  });

  it("幅が狭くても、下に十分な高さがなければ右に置く", () => {
    expect(calculateLayout(586, 330).waterWidth).toBe(600);
  });
});

describe("displacementToColor", () => {
  /** 色の明るさ */
  const brightness = (/** @type {number} */ displacement) =>
    displacementToColor(displacement).reduce((sum, value) => sum + value);

  it("変位が大きいほど明るい", () => {
    const levels = [-4, -2, 0, 2, 4].map(brightness);
    expect(levels).toEqual([...levels].sort((a, b) => a - b));
    expect(new Set(levels).size).toBe(5);
  });

  it("最大値を超える変位は、最大値と同じ色にする", () => {
    expect(displacementToColor(9)).toEqual(displacementToColor(4));
  });
});
