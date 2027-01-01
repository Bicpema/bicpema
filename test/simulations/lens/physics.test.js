import { describe, it, expect } from "vitest";
import {
  computeConvexLensImageDistance,
  computeConcaveLensImageDistance,
  computeMagnification,
  computeObjectDistance
} from "../../../vite/simulations/lens/ts/physics.js";

describe("computeObjectDistance", () => {
  it("レンズと物体の位置の差を返す", () => {
    expect(computeObjectDistance(512, 100)).toBe(412);
  });

  it("物体がレンズの位置にあっても、倍率が1に近い値に定まる", () => {
    const a = computeObjectDistance(512, 512);

    expect(a).toBeGreaterThan(0);
    for (const b of [
      computeConvexLensImageDistance(a, 256),
      computeConcaveLensImageDistance(a, 256)
    ]) {
      expect(computeMagnification(b, a)).toBeCloseTo(1, 1);
    }
  });
});

describe("computeConvexLensImageDistance", () => {
  it("b = a*f / (f - a) の式に一致する", () => {
    const a = 30;
    const f = 10;

    expect(computeConvexLensImageDistance(a, f)).toBeCloseTo(
      (a * f) / (f - a),
      10
    );
  });

  it("物体が焦点上にあるとき像の距離は Infinity になる", () => {
    expect(computeConvexLensImageDistance(10, 10)).toBe(Infinity);
  });

  it("物体が焦点距離の2倍の位置にあるとき、像の距離の大きさも焦点距離の2倍になる", () => {
    const f = 10;
    const a = 2 * f;

    const b = computeConvexLensImageDistance(a, f);

    expect(Math.abs(b)).toBeCloseTo(2 * f, 8);
  });

  it("物体が焦点距離に近づくほど像の距離の大きさは大きくなる", () => {
    const f = 10;
    const farB = computeConvexLensImageDistance(9, f);
    const closerB = computeConvexLensImageDistance(9.9, f);

    expect(Math.abs(closerB)).toBeGreaterThan(Math.abs(farB));
  });
});

describe("computeConcaveLensImageDistance", () => {
  it("b = a*f / (a + f) の式に一致する", () => {
    const a = 30;
    const f = 10;

    expect(computeConcaveLensImageDistance(a, f)).toBeCloseTo(
      (a * f) / (a + f),
      10
    );
  });

  it("像までの距離の大きさは常に物体距離より小さくなる（凹レンズは縮小した虚像を作る）", () => {
    const a = 30;
    const f = 10;

    const b = computeConcaveLensImageDistance(a, f);

    expect(Math.abs(b)).toBeLessThan(a);
  });

  it("焦点距離が長いほど像までの距離も長くなる", () => {
    const a = 30;

    const shortF = computeConcaveLensImageDistance(a, 5);
    const longF = computeConcaveLensImageDistance(a, 20);

    expect(longF).toBeGreaterThan(shortF);
  });
});

describe("computeMagnification", () => {
  it("倍率は像の距離と物体の距離の比になる", () => {
    expect(computeMagnification(20, 10)).toBe(2);
    expect(computeMagnification(5, 10)).toBe(0.5);
  });
});

describe("境界値", () => {
  it("焦点距離や物体距離が0なら像の距離は0になる", () => {
    expect(computeConvexLensImageDistance(100, 0)).toBeCloseTo(0);
    expect(computeConvexLensImageDistance(0, 100)).toBeCloseTo(0);
    expect(computeConcaveLensImageDistance(0, 100)).toBeCloseTo(0);
  });

  it("物体が焦点上にある凸レンズは像ができない（無限遠）", () => {
    expect(computeConvexLensImageDistance(100, 100)).toBe(Infinity);
  });
});
