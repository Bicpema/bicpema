import { describe, expect, it } from "vitest";
import {
  advancePhase,
  calculateAcVoltage,
  calculateCurrent,
  calculateEffectiveValue,
  calculateLoadPower
} from "../../../vite/simulations/direct-and-alternating-current/ts/physics.js";

describe("advancePhase", () => {
  it("1周期で元の位相に戻る", () => {
    let phase = 0;
    for (let i = 0; i < 4; i++) phase = advancePhase(phase, 0.5, 0.5);
    expect(Math.sin(phase)).toBeCloseTo(0);
    expect(Math.cos(phase)).toBeCloseTo(1);
  });

  it("4分の1周期でπ/2進む", () => {
    expect(advancePhase(0, 0.5, 0.5)).toBeCloseTo(Math.PI / 2);
  });
});

it.each([
  [0, 0],
  [Math.PI / 2, 8],
  [Math.PI, 0],
  [(3 * Math.PI) / 2, -8]
])("最大値8 Vの交流は、位相%fで%f Vになる", (phase, expected) => {
  expect(calculateAcVoltage(8, phase)).toBeCloseTo(expected);
});

it("最大値141 Vの実効値は約100 Vになる", () => {
  expect(calculateEffectiveValue(141.421)).toBeCloseTo(100, 2);
});

describe("calculateCurrent", () => {
  it.each([
    [5, 10, 0.5],
    [-5, 10, -0.5],
    [0, 10, 0]
  ])("豆電球は、%f V・%f Ωで%f Aになる", (voltage, resistance, expected) => {
    expect(calculateCurrent(voltage, resistance, "bulb")).toBeCloseTo(expected);
  });

  it.each([
    [7, 0.5],
    [2, 0],
    [1, 0],
    [0, 0],
    [-7, 0]
  ])("LEDは、%f V・10 Ωで%f Aになる", (voltage, expected) => {
    expect(calculateCurrent(voltage, 10, "led")).toBeCloseTo(expected);
  });
});

it("豆電球では、実効値と直流の電圧が等しいとき、平均の電力が等しい", () => {
  const maxVoltage = 10;
  const resistance = 20;
  const count = 1000;
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const voltage = calculateAcVoltage(maxVoltage, (2 * Math.PI * i) / count);
    const current = calculateCurrent(voltage, resistance, "bulb");
    sum += calculateLoadPower(current, resistance, "bulb");
  }
  const dcCurrent = calculateCurrent(
    calculateEffectiveValue(maxVoltage),
    resistance,
    "bulb"
  );
  // V²/R = 50/20 = 2.5 W
  expect(sum / count).toBeCloseTo(2.5);
  expect(calculateLoadPower(dcCurrent, resistance, "bulb")).toBeCloseTo(2.5);
});
