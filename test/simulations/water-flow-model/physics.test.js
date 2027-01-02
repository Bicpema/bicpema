import { describe, expect, it } from "vitest";
import {
  computeTotalResistance,
  solveCircuit
} from "../../../vite/simulations/water-flow-model/ts/physics.js";

describe("computeTotalResistance", () => {
  it("抵抗1つの回路では、R2に関係なくR1になる", () => {
    expect(computeTotalResistance("single", 20, 30)).toBe(20);
  });

  it("直列では和になる", () => {
    expect(computeTotalResistance("series", 20, 30)).toBe(50);
  });

  it("並列では逆数の和の逆数になる", () => {
    expect(computeTotalResistance("parallel", 20, 30)).toBeCloseTo(12);
    expect(computeTotalResistance("parallel", 10, 10)).toBeCloseTo(5);
  });
});

describe("solveCircuit", () => {
  it("抵抗1つの回路は、オームの法則に従う", () => {
    const { totalCurrent, resistors } = solveCircuit("single", 6, 20, 30);
    expect(totalCurrent).toBeCloseTo(0.3);
    expect(resistors).toEqual([{ resistance: 20, voltage: 6, current: 0.3 }]);
  });

  it("直列では電流が等しく、電圧は抵抗の比に分かれて和が電源の電圧になる", () => {
    const { totalCurrent, resistors } = solveCircuit("series", 6, 20, 30);
    expect(totalCurrent).toBeCloseTo(0.12);
    expect(resistors.map(({ current }) => current)).toEqual([
      totalCurrent,
      totalCurrent
    ]);
    expect(resistors[0].voltage).toBeCloseTo(2.4);
    expect(resistors[1].voltage).toBeCloseTo(3.6);
  });

  it("並列では電圧が等しく、電流の和が全体の電流になる", () => {
    const { totalCurrent, resistors } = solveCircuit("parallel", 6, 20, 30);
    expect(resistors.map(({ voltage }) => voltage)).toEqual([6, 6]);
    expect(resistors[0].current).toBeCloseTo(0.3);
    expect(resistors[1].current).toBeCloseTo(0.2);
    expect(totalCurrent).toBeCloseTo(0.5);
  });

  it.each(/** @type {const} */ (["single", "series", "parallel"]))(
    "電圧が0Vなら、電流と電圧はすべて0になる（%s）",
    (type) => {
      const { totalCurrent, resistors } = solveCircuit(type, 0, 20, 30);
      expect(totalCurrent).toBe(0);
      for (const { voltage, current } of resistors) {
        expect([voltage, current]).toEqual([0, 0]);
      }
    }
  );
});
