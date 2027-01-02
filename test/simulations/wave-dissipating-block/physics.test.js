import { describe, expect, it } from "vitest";
import {
  calculateAttenuation,
  calculateDisplacement,
  calculateLossRate,
  calculateReflectionRatio,
  calculateWaveEnergy,
  calculateWaveSpeed
} from "../../../vite/simulations/wave-dissipating-block/ts/physics.js";

const WALL_X = 100;

/**
 * 波が十分に届いた後の1周期で、海面が最も高くなる値を求める。
 * @param {number} x - 位置 (m)
 * @param {{ amplitude: number, wavelength: number, blockWidth: number }} condition - 条件
 */
function maxDisplacement(x, condition) {
  const steps = 400;
  return Math.max(
    ...Array.from({ length: steps }, (_, i) =>
      calculateDisplacement(
        x,
        1000 + (i * condition.wavelength) / steps,
        condition
      )
    )
  );
}

describe("calculateWaveSpeed", () => {
  it("波長が水深よりずっと長いと、√(gh)に近づく", () => {
    expect(calculateWaveSpeed(10000)).toBeCloseTo(Math.sqrt(9.8 * 5), 3);
  });

  it("波長が水深よりずっと短いと、√(gλ/2π)に近づく", () => {
    expect(calculateWaveSpeed(1)).toBeCloseTo(
      Math.sqrt(9.8 / (2 * Math.PI)),
      6
    );
  });
});

describe("減衰と反射", () => {
  it("ブロックがなければ、弱まらずに反射する", () => {
    expect(calculateAttenuation(0, 40)).toBe(1);
    expect(calculateReflectionRatio({ wavelength: 40, blockWidth: 0 })).toBe(1);
  });

  it("2つの区間を続けて進むと、それぞれの比の積になる", () => {
    expect(calculateAttenuation(15, 40)).toBeCloseTo(
      calculateAttenuation(5, 40) * calculateAttenuation(10, 40)
    );
  });

  it("反射波は、ブロックの区間を往復した分だけ弱まる", () => {
    expect(
      calculateReflectionRatio({ wavelength: 40, blockWidth: 10 })
    ).toBeCloseTo(calculateAttenuation(10, 40) ** 2);
  });

  it("区間が広いほど、波長が短いほど、反射波が小さくなる", () => {
    const base = calculateReflectionRatio({ wavelength: 40, blockWidth: 10 });
    expect(
      calculateReflectionRatio({ wavelength: 40, blockWidth: 20 })
    ).toBeLessThan(base);
    expect(
      calculateReflectionRatio({ wavelength: 20, blockWidth: 10 })
    ).toBeLessThan(base);
  });
});

describe("エネルギー", () => {
  it("振幅の2乗に比例する", () => {
    expect(calculateWaveEnergy(0)).toBe(0);
    // ρgA²/2 = 1030 × 9.8 × 1² / 2 = 5047 J/m²
    expect(calculateWaveEnergy(1)).toBeCloseTo(5.047);
    expect(calculateWaveEnergy(0.5)).toBeCloseTo(5.047 / 4);
  });

  it.each([
    [1, 0],
    [0.5, 0.75],
    [0, 1]
  ])("反射波の振幅の比が%fなら、失われる割合は%fになる", (ratio, expected) => {
    expect(calculateLossRate(ratio)).toBeCloseTo(expected);
  });
});

describe("calculateDisplacement", () => {
  const open = { amplitude: 0.5, wavelength: 40, blockWidth: 0 };
  const block = { ...open, blockWidth: 10 };

  it("波の先端が届くまでは、海面は静か", () => {
    expect(calculateDisplacement(60, 60, open)).toBe(0);
    expect(calculateDisplacement(80, 60, open)).toBe(0);
    expect(calculateDisplacement(50, 60, open)).toBeCloseTo(0.5);
  });

  it("ブロックの手前では、反射波が戻るまでブロックの有無で変わらない", () => {
    expect(calculateDisplacement(50, 145, block)).toBe(
      calculateDisplacement(50, 145, open)
    );
    expect(calculateDisplacement(50, 160, block)).not.toBeCloseTo(
      calculateDisplacement(50, 160, open)
    );
  });

  it("ブロックがないと、護岸の前の海面は入射波の2倍の高さまで揺れる", () => {
    expect(maxDisplacement(WALL_X, open)).toBeCloseTo(1, 3);
    // 護岸から4分の1波長の位置は、反射波と打ち消し合う節になる
    expect(maxDisplacement(WALL_X - 10, open)).toBeCloseTo(0, 3);
  });

  it("ブロックがあると、護岸の前の海面の揺れが小さくなる", () => {
    expect(maxDisplacement(WALL_X, block)).toBeCloseTo(
      2 * 0.5 * calculateAttenuation(10, 40),
      3
    );
  });

  it("海面は、ブロックの区間の境目でつながっている", () => {
    for (const travel of [95, 150, 237]) {
      expect(calculateDisplacement(90 - 1e-6, travel, block)).toBeCloseTo(
        calculateDisplacement(90 + 1e-6, travel, block),
        5
      );
    }
  });
});
