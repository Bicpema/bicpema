import { describe, it, expect } from "vitest";
import {
  computeLayout,
  BALL_RADIUS_RATIO,
  CONTROLS_SPACE
} from "../../../vite/simulations/spring/ts/layout.js";

/**
 * 下のばねのおもりが最も下がったときの下端を返す。
 * @param {number} height - canvasの高さ
 * @param {number[]} amplitudes - 上下のばねの振幅
 * @returns {number} 下端のy座標
 */
function lowestBottom(height, amplitudes) {
  const { sectionHeight, equilibriumY, amplitudeScale } = computeLayout(
    height,
    amplitudes
  );
  return (
    sectionHeight +
    equilibriumY +
    Math.max(...amplitudes) * amplitudeScale +
    height * BALL_RADIUS_RATIO
  );
}

describe("ばね振り子の配置", () => {
  it.each([
    [660, [100, 100]],
    [607, [100, 100]],
    [660, [200, 50]],
    [315, [100, 100]]
  ])(
    "canvasの高さ%i・振幅%jで、おもりが再生操作ボタンの領域に入らない",
    (height, amplitudes) => {
      expect(lowestBottom(height, amplitudes)).toBeLessThan(
        height - CONTROLS_SPACE
      );
    }
  );

  it("区画に収まる振幅は縮小しない", () => {
    expect(computeLayout(660, [100, 100]).amplitudeScale).toBe(1);
  });
});
