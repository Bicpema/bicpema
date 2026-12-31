import { describe, it, expect } from "vitest";
import {
  CAMERA_DISTANCE,
  P5_FOCAL_LENGTH,
  POLARIZER_SIZE,
  POLARIZER_Z
} from "../../../vite/simulations/cellophane/ts/constants.js";
import {
  computeCameraDistance,
  computeOpticalPathDifference,
  computeTransmittance
} from "../../../vite/simulations/cellophane/ts/physics.js";

describe("computeOpticalPathDifference", () => {
  it("枚数0では光路差は0になる", () => {
    expect(computeOpticalPathDifference(0, 212.6)).toBe(0);
  });

  it("光路差はセロハンの枚数に比例する", () => {
    const perSheet = 212.6;

    expect(computeOpticalPathDifference(3, perSheet)).toBeCloseTo(
      3 * perSheet,
      10
    );
  });
});

describe("computeTransmittance", () => {
  it("光路差0のとき透過率は0になる（直交ニコルで暗状態）", () => {
    expect(computeTransmittance(0, 600)).toBeCloseTo(0, 10);
  });

  it("光路差が波長の半分のとき透過率は最大の1になる", () => {
    const wavelength = 600;

    expect(computeTransmittance(wavelength / 2, wavelength)).toBeCloseTo(1, 10);
  });

  it("光路差が波長の整数倍のとき透過率は0に戻る（周期性）", () => {
    const wavelength = 600;

    expect(computeTransmittance(wavelength, wavelength)).toBeCloseTo(0, 8);
    expect(computeTransmittance(wavelength * 2, wavelength)).toBeCloseTo(0, 8);
  });

  it("透過率は常に0〜1の範囲に収まる", () => {
    const wavelength = 550;
    for (let opd = 0; opd <= 2000; opd += 37) {
      const t = computeTransmittance(opd, wavelength);
      expect(t).toBeGreaterThanOrEqual(0);
      expect(t).toBeLessThanOrEqual(1);
    }
  });
});

describe("computeCameraDistance", () => {
  it("幅に合わせない場合は、canvasの幅が狭くても初期値のままにする", () => {
    expect(computeCameraDistance(222, false)).toBe(CAMERA_DISTANCE);
  });

  it("幅に合わせる場合でも、canvasの幅が十分に広ければ初期値のままにする", () => {
    expect(computeCameraDistance(1024, true)).toBe(CAMERA_DISTANCE);
  });

  it.each([222, 280, 412, 540])(
    "幅%ipxのcanvasに、偏光板の手前の端が収まる",
    (width) => {
      const distance = computeCameraDistance(width, true);
      // 手前の端が、画面の中央から横方向に離れる距離 (px)
      const offset =
        (P5_FOCAL_LENGTH * POLARIZER_Z) / (distance - POLARIZER_SIZE / 2);

      expect(offset).toBeLessThan(width / 2);
    }
  );
});
