import { describe, expect, it } from "vitest";
import {
  calculateArrivalTime,
  calculateDistance,
  calculateDuration,
  calculatePDisplacement,
  calculatePStrain,
  calculatePsTime,
  calculateSDisplacement,
  calculateSeismogram
} from "../../../vite/simulations/p-s-time/ts/physics.js";
import { INPUT_RANGES } from "../../../vite/simulations/p-s-time/ts/constants.js";

const speeds = { pSpeed: 8, sSpeed: 4 };

describe("calculateDistance", () => {
  it("水平方向の距離と深さの差から、直線距離を求める", () => {
    const hypocenter = { x: 20, depth: 30 };
    expect(calculateDistance(hypocenter, { x: 60, depth: 0 })).toBeCloseTo(50);
    expect(calculateDistance(hypocenter, { x: 20, depth: 0 })).toBe(30);
    expect(calculateDistance(hypocenter, hypocenter)).toBe(0);
  });
});

describe("calculateArrivalTime", () => {
  it.each([
    [0, 8, 0],
    [80, 8, 10],
    [80, 4, 20]
  ])("距離%d km・速さ%d km/sなら%d秒", (distance, speed, expected) => {
    expect(calculateArrivalTime(distance, speed)).toBeCloseTo(expected);
  });
});

describe("calculatePsTime", () => {
  it("S波とP波の到着時刻の差になる", () => {
    expect(calculatePsTime(80, speeds)).toBeCloseTo(10);
  });

  it("震源距離に比例する", () => {
    const psTime = calculatePsTime(50, speeds);
    expect(calculatePsTime(0, speeds)).toBe(0);
    expect(calculatePsTime(100, speeds)).toBeCloseTo(psTime * 2);
    expect(calculatePsTime(150, speeds)).toBeCloseTo(psTime * 3);
  });

  it("大森公式で震源距離を求められる", () => {
    const pSpeed = 7;
    const sSpeed = 3.5;
    const k = (pSpeed * sSpeed) / (pSpeed - sSpeed);
    expect(k * calculatePsTime(120, { pSpeed, sSpeed })).toBeCloseTo(120);
  });

  it("入力できる範囲では、必ずS波が遅れて到着する", () => {
    expect(INPUT_RANGES.sSpeed.max).toBeLessThan(INPUT_RANGES.pSpeed.min);
    expect(
      calculatePsTime(10, {
        pSpeed: INPUT_RANGES.pSpeed.min,
        sSpeed: INPUT_RANGES.sSpeed.max
      })
    ).toBeGreaterThan(0);
  });
});

describe("変位", () => {
  it.each([
    ["P波", calculatePDisplacement],
    ["S波", calculateSDisplacement]
  ])("%sは到着するまで揺れず、到着後に揺れる", (_name, calculate) => {
    expect(calculate(40, 9.9, 4)).toBe(0);
    expect(calculate(40, 10, 4)).toBe(0);
    expect(calculate(40, 10.5, 4)).toBeGreaterThan(0);
  });

  it("到着してからの時間が同じなら、震源距離によらず同じ揺れになる", () => {
    expect(calculatePDisplacement(80, 11, 8)).toBeCloseTo(
      calculatePDisplacement(160, 21, 8)
    );
  });

  it("時間が経つと揺れが小さくなる", () => {
    expect(Math.abs(calculateSDisplacement(0, 100.5, 4))).toBeLessThan(0.01);
  });
});

describe("calculatePStrain", () => {
  it("波の到着前は、粒子の間隔が変わらない", () => {
    expect(calculatePStrain(80, 5, 8)).toBe(0);
  });

  it("波の先端では密になり、半周期後ろでは疎になる", () => {
    // 振動数0.3 Hz・速さ8 km/sなので、半波長は約13.3 km
    expect(calculatePStrain(79, 10, 8)).toBeLessThan(0);
    expect(calculatePStrain(79 - 13.3, 10, 8)).toBeGreaterThan(0);
  });
});

describe("calculateSeismogram", () => {
  it("P波の到着前は揺れない", () => {
    expect(calculateSeismogram(80, 9, speeds)).toBe(0);
  });

  it("P波の到着からS波の到着までは、P波だけで揺れる", () => {
    expect(calculateSeismogram(80, 11, speeds)).toBe(
      calculatePDisplacement(80, 11, 8)
    );
  });

  it("S波の到着後は、P波より大きく揺れる", () => {
    /** @param {number} from - 調べる時間の始まり */
    const maxShake = (from) =>
      Math.max(
        ...Array.from({ length: 50 }, (_, i) =>
          Math.abs(calculateSeismogram(80, from + i * 0.1, speeds))
        )
      );
    expect(maxShake(20)).toBeGreaterThan(maxShake(10));
  });
});

describe("calculateDuration", () => {
  it("最も遠い観測点へのS波の到着に10秒を加え、10秒単位に切り上げる", () => {
    expect(calculateDuration([40, 120, 80], 4)).toBe(40);
    expect(calculateDuration([124], 4)).toBe(50);
  });
});
