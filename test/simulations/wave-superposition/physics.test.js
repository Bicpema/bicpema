import { describe, expect, it } from "vitest";
import {
  calculateDisplacement,
  calculateDisplacements,
  calculateDistances,
  calculatePathDifferenceRatio,
  formatDisplacements
} from "../../../vite/simulations/wave-superposition/ts/physics.js";

const settings = {
  amplitude1: 1,
  amplitude2: 1,
  wavelength: 8,
  frequency: 0.5,
  separation: 20
};

describe("calculateDisplacement", () => {
  it("波源は、4分の1周期で正の最大、4分の3周期で負の最大になる", () => {
    expect(calculateDisplacement(2, 0, 0.5, settings)).toBeCloseTo(2);
    expect(calculateDisplacement(2, 0, 1, settings)).toBeCloseTo(0);
    expect(calculateDisplacement(2, 0, 1.5, settings)).toBeCloseTo(-2);
  });

  it("波は v = fλ の速さで伝わり、届くまで変位は0のまま", () => {
    // v = 0.5 Hz × 8 cm = 4 cm/s なので、12 cm先には3秒後に届く
    expect(calculateDisplacement(1, 12, 0, settings)).toBe(0);
    expect(calculateDisplacement(1, 12, 2.9, settings)).toBe(0);
    expect(calculateDisplacement(1, 12, 3, settings)).toBe(0);
    expect(calculateDisplacement(1, 12, 3.5, settings)).toBeCloseTo(1);
  });

  it("1波長離れた点は、同じ変位になる", () => {
    expect(calculateDisplacement(1, 3, 10.3, settings)).toBeCloseTo(
      calculateDisplacement(1, 11, 10.3, settings)
    );
  });
});

it("2つの波源は、中央から左右に等しく離れている", () => {
  expect(calculateDistances({ x: 0, y: 0 }, 20)).toEqual([10, 10]);
  expect(calculateDistances({ x: -10, y: 0 }, 20)).toEqual([0, 20]);
  expect(calculateDistances({ x: 10, y: 15 }, 20)).toEqual([25, 15]);
});

describe("calculateDisplacements", () => {
  it("2つの波源から等しい距離の点では、強め合って振幅が2倍になる", () => {
    // 距離10 cmには2.5秒後に届き、その4分の1周期後に最大になる
    const { wave1, wave2, sum } = calculateDisplacements(
      { x: 0, y: 0 },
      3,
      settings
    );
    expect(wave1).toBeCloseTo(1);
    expect(wave2).toBeCloseTo(1);
    expect(sum).toBeCloseTo(2);
  });

  it("距離の差が半波長の点では、弱め合って変位が0になる", () => {
    // 距離は12 cmと8 cm
    for (const time of [5, 5.3, 6.7]) {
      const { wave1, wave2, sum } = calculateDisplacements(
        { x: 2, y: 0 },
        time,
        settings
      );
      expect(wave1).toBeCloseTo(-wave2);
      expect(sum).toBeCloseTo(0);
    }
  });

  it("振幅が0の波は、合成波に影響しない", () => {
    const { wave1, wave2, sum } = calculateDisplacements({ x: 5, y: 7 }, 9.1, {
      ...settings,
      amplitude2: 0
    });
    expect(wave2).toBeCloseTo(0);
    expect(wave1).not.toBeCloseTo(0);
    expect(sum).toBeCloseTo(wave1);
  });
});

it("距離の差を、波長の倍数で求める", () => {
  expect(calculatePathDifferenceRatio({ x: 0, y: 9 }, settings)).toBe(0);
  expect(calculatePathDifferenceRatio({ x: 2, y: 0 }, settings)).toBe(0.5);
  expect(calculatePathDifferenceRatio({ x: -4, y: 0 }, settings)).toBe(1);
});

describe("formatDisplacements", () => {
  it("丸めた値どうしでも、合成波が2つの波の和になる", () => {
    expect(
      formatDisplacements({ wave1: 1.004, wave2: 1.004, sum: 2.008 })
    ).toEqual({ wave1: "1.00", wave2: "1.00", sum: "2.00" });
  });

  it("負の0を表示しない", () => {
    expect(
      formatDisplacements({ wave1: -0.001, wave2: 0.5, sum: 0.499 }).wave1
    ).toBe("0.00");
  });
});
