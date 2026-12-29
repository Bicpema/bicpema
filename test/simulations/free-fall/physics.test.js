import { describe, it, expect } from "vitest";
import { computeDragFreeFall } from "../../../vite/simulations/free-fall/ts/physics.js";

// 通常の値の計算は bicpema-lib 側で確認するため、不正な値の扱いだけを確認する
describe("computeDragFreeFall", () => {
  it("k が NaN の場合は抵抗なし扱いとして NaN を伝播させない", () => {
    const { distanceFallen, velocity } = computeDragFreeFall({
      t: 1,
      gravity: 9.8,
      k: NaN
    });

    expect(Number.isFinite(velocity)).toBe(true);
    expect(Number.isFinite(distanceFallen)).toBe(true);
    expect(velocity).toBeCloseTo(9.8, 5);
  });

  it("k が Infinity の場合は抵抗なし扱いとして NaN を伝播させない", () => {
    const { distanceFallen, velocity } = computeDragFreeFall({
      t: 1,
      gravity: 9.8,
      k: Infinity
    });

    expect(Number.isFinite(velocity)).toBe(true);
    expect(Number.isFinite(distanceFallen)).toBe(true);
  });
});
