import { describe, it, expect, vi } from "vitest";
import { drawSimulation } from "../../../vite/simulations/specific-heat-and-heat-capacity/ts/logic.js";
import { state } from "../../../vite/simulations/specific-heat-and-heat-capacity/ts/state.js";
import { updateHeatGraph } from "../../../vite/simulations/specific-heat-and-heat-capacity/ts/graph.js";

vi.mock(
  "../../../vite/simulations/specific-heat-and-heat-capacity/ts/graph.js",
  () => ({ updateHeatGraph: vi.fn() })
);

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

/**
 * 物質Aの温度変化を、グラフへ渡す値から求める。
 * @param {number} material - 物質の番号
 * @param {number} mass - 質量の番号
 */
function riseOfA(material, mass) {
  /** @type {any} */ (state).burnerImg = { width: 100, height: 100 };
  state.materialA = material;
  state.materialB = 0;
  state.massA = mass;
  state.massB = 0;
  drawSimulation(
    mockP({
      width: 1200,
      height: 800,
      drawingContext: {
        createRadialGradient: () => ({ addColorStop: () => undefined })
      }
    })
  );
  return vi.mocked(updateHeatGraph).mock.lastCall?.[0] ?? Number.NaN;
}

describe("同じ熱量を加えたときの温度変化", () => {
  it("比熱が大きい物質ほど上がりにくい", () => {
    const rises = [0, 1, 2, 3, 4].map((material) => riseOfA(material, 1));

    expect(rises.every((rise) => rise > 0)).toBe(true);
    expect(rises).toEqual([...rises].sort((x, y) => x - y));
  });

  it("質量が3倍なら温度変化は3分の1になる", () => {
    expect(riseOfA(0, 1) / riseOfA(0, 0)).toBeCloseTo(3);
  });
});
