import { describe, expect, it } from "vitest";
import {
  angleTo,
  computeField,
  computeFieldAngle,
  computeFieldLines,
  fillAngles,
  normalizeAngle,
  polesOf
} from "../../../vite/simulations/magnetic-field-bar-magnet/ts/physics.js";

/** 右向きの棒磁石 */
const magnet = { x: 500, y: 280, angle: 0, strength: 3 };

describe("normalizeAngle", () => {
  it.each([
    [0, 0],
    [360, 0],
    [-90, 270],
    [725, 5]
  ])("%s度を%s度にそろえる", (angle, expected) => {
    expect(normalizeAngle(angle)).toBe(expected);
  });
});

describe("angleTo", () => {
  it("画面の上向きを90度とする", () => {
    expect(angleTo({ x: 0, y: 0 }, { x: 0, y: -10 })).toBeCloseTo(90);
  });
});

describe("polesOf", () => {
  it("向きの側にN極、反対側に同じ強さのS極を置く", () => {
    const [north, south] = polesOf([{ ...magnet, angle: 90 }]);
    expect(north.x).toBeCloseTo(500);
    expect(north.y).toBeLessThan(280);
    expect(south.y).toBeGreaterThan(280);
    expect(north.strength).toBe(3);
    expect(south.strength).toBe(-3);
  });
});

describe("computeField", () => {
  it("1つの磁極の磁場は、距離の2乗に反比例する", () => {
    const pole = { x: 0, y: 0, strength: 2 };
    expect(computeField([pole], 10, 0).x).toBeCloseTo(0.02);
    expect(computeField([pole], 20, 0).x).toBeCloseTo(0.005);
  });

  it("複数の棒磁石の磁場は、それぞれの磁場の和になる", () => {
    const other = { x: 300, y: 100, angle: 40, strength: 5 };
    const a = computeField(polesOf([magnet]), 420, 350);
    const b = computeField(polesOf([other]), 420, 350);
    const sum = computeField(polesOf([magnet, other]), 420, 350);
    expect(sum.x).toBeCloseTo(a.x + b.x, 12);
    expect(sum.y).toBeCloseTo(a.y + b.y, 12);
  });

  it("磁極と同じ位置でも有限の値になる", () => {
    const field = computeField([{ x: 1, y: 1, strength: 1 }], 1, 1);
    expect(field).toEqual({ x: 0, y: 0 });
  });
});

describe("computeFieldAngle", () => {
  it.each([
    ["N極の先では棒磁石と同じ向き", { x: 700, y: 280 }, 0],
    ["S極の先では棒磁石と同じ向き", { x: 300, y: 280 }, 0],
    ["真横では棒磁石と逆向き", { x: 500, y: 100 }, 180]
  ])("%s", (_name, point, expected) => {
    expect(computeFieldAngle(polesOf([magnet]), point)).toBeCloseTo(expected);
  });

  it("極を反転すると、磁場も逆向きになる", () => {
    const point = { x: 620, y: 150 };
    const before = computeFieldAngle(polesOf([magnet]), point) ?? NaN;
    const after =
      computeFieldAngle(polesOf([{ ...magnet, angle: 180 }]), point) ?? NaN;
    expect(normalizeAngle(after - before)).toBeCloseTo(180);
  });

  it("磁場が0の点ではnullを返す", () => {
    const facing = { ...magnet, x: 900, angle: 180 };
    const middle = { x: 700, y: 280 };
    expect(computeFieldAngle(polesOf([magnet, facing]), middle)).toBeNull();
  });
});

describe("fillAngles", () => {
  it("磁力線がなければ、必要な本数を等間隔に並べる", () => {
    expect(fillAngles([], 4)).toEqual([45, 135, 225, 315]);
  });

  it("空いている方向だけを等間隔に補う", () => {
    expect(fillAngles([0, 90], 4)).toEqual([180, 270]);
  });

  it("すべての方向にあれば補わない", () => {
    expect(fillAngles([0, 90, 180, 270], 4)).toEqual([]);
  });
});

describe("computeFieldLines", () => {
  /**
   * 1本の棒磁石の磁力線上で一定になる値（cosθN - cosθS）を求める。
   * @param {{ x: number, y: number }} point - 位置
   */
  const invariant = ({ x, y }) => {
    const [north, south] = polesOf([magnet]);
    return (
      (x - north.x) / Math.hypot(x - north.x, y - north.y) -
      (x - south.x) / Math.hypot(x - south.x, y - south.y)
    );
  };

  it("1本の棒磁石の磁力線は、理論上の曲線に一致する", () => {
    for (const line of computeFieldLines([magnet])) {
      const expected = invariant(line[0]);
      for (const point of line) {
        expect(Math.abs(invariant(point) - expected)).toBeLessThan(0.03);
      }
    }
  });

  it("磁力の強さに比例した本数が、N極から出てS極に入る", () => {
    for (const strength of [1, 3, 5]) {
      const [north, south] = polesOf([magnet]);
      const lines = computeFieldLines([{ ...magnet, strength }]);
      const near = (
        /** @type {{ x: number, y: number }} */ point,
        /** @type {{ x: number, y: number }} */ pole
      ) => Math.hypot(point.x - pole.x, point.y - pole.y) < 7;
      const leaving = lines.filter((line) => near(line[0], north));
      const entering = lines.filter((line) =>
        near(line[line.length - 1], south)
      );
      expect(leaving.length).toBe(strength * 6);
      expect(entering.length).toBe(strength * 6);
    }
  });

  it("すべての磁力線で、点の並びが合成磁場の向きに沿う", () => {
    const magnets = [
      magnet,
      { x: 260, y: 200, angle: 200, strength: 5 },
      { x: 720, y: 420, angle: 75, strength: 1 }
    ];
    const poles = polesOf(magnets);
    for (const line of computeFieldLines(magnets)) {
      for (let i = 1; i < line.length; i++) {
        const [from, to] = [line[i - 1], line[i]];
        const field = computeField(
          poles,
          (from.x + to.x) / 2,
          (from.y + to.y) / 2
        );
        const dot = field.x * (to.x - from.x) + field.y * (to.y - from.y);
        expect(dot).toBeGreaterThan(0);
      }
    }
  });

  it("棒磁石が完全に重なっても、有限の値で計算を終える", () => {
    const lines = computeFieldLines([magnet, { ...magnet, angle: 180 }]);
    for (const { x, y } of lines.flat()) {
      expect(Number.isFinite(x) && Number.isFinite(y)).toBe(true);
    }
  });
});
