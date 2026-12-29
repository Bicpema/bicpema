import { describe, it, expect } from "vitest";
import { valueInit } from "../../../vite/simulations/pendulum-wave/ts/init.js";
import { state } from "../../../vite/simulations/pendulum-wave/ts/state.js";

const p = /** @type {any} */ ({ width: 1000, asin: Math.asin });

/**
 * 長さの列を持つ表のモックを状態に設定して、振り子を作る。
 * @param {number[]} lengths - 各行の長さ
 */
function createBalls(lengths) {
  const s = /** @type {any} */ (state);
  s.weightImage = { resize: () => undefined };
  s.pendulumData = {
    getRowCount: () => lengths.length,
    getNum: (/** @type {number} */ row) => lengths[row]
  };
  valueInit(p);
  return state.balls;
}

describe("valueInit", () => {
  it("行数の分だけ、最大100本の振り子を作る", () => {
    expect(createBalls([200, 300])).toHaveLength(2);
    expect(createBalls(Array(150).fill(200))).toHaveLength(100);
  });

  it("数値でない値や支点より短い長さの行は読み飛ばす", () => {
    const balls = createBalls([200, Number.NaN, 0, 50, 300]);

    expect(balls.map((ball) => ball.length)).toEqual([200, 300]);
  });
});
