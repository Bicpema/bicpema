import { describe, it, expect } from "vitest";
import { drawSimulation } from "../../../vite/simulations/specific-heat-and-heat-capacity/ts/logic.js";
import { state } from "../../../vite/simulations/specific-heat-and-heat-capacity/ts/state.js";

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
 * 物質Aのグラフ線が上がる高さ（温度変化）を描画内容から求める。
 * @param {number} material - 物質の番号
 * @param {number} mass - 質量の番号
 */
function riseOfA(material, mass) {
  /** @type {any} */ (state).burnerImg = { width: 100, height: 100 };
  state.materialA = material;
  state.materialB = 0;
  state.massA = mass;
  state.massB = 0;
  let color = "";
  /** @type {number[]} */
  const rises = [];
  drawSimulation(
    mockP({
      width: 1200,
      height: 800,
      drawingContext: {
        createRadialGradient: () => ({ addColorStop: () => undefined }),
        setLineDash: () => undefined
      },
      stroke: (/** @type {number[]} */ ...args) => {
        color = args.join();
      },
      line: (
        /** @type {number} */ _x1,
        /** @type {number} */ y1,
        /** @type {number} */ _x2,
        /** @type {number} */ y2
      ) => {
        if (color === "255,0,0" && y1 !== y2) rises.push(y1 - y2);
      }
    })
  );
  return rises[0];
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
