import { describe, it, expect, beforeAll } from "vitest";
import { loadRapier2D } from "../../../vite/ts/physics/rapier.js";
import {
  RapierPendulum,
  TIME_STEP
} from "../../../vite/simulations/pendulum/ts/rapier-pendulum.js";

const LENGTH_M = 0.1;
const GRAVITY = 9.8;

describe("RapierPendulum", () => {
  /** @type {Awaited<ReturnType<typeof loadRapier2D>>} */
  let rapier;
  beforeAll(async () => {
    rapier = await loadRapier2D();
  });

  it("初期状態の振れ角は指定した初期角度になる", () => {
    const theta0 = (10 * Math.PI) / 180;
    const pendulum = new RapierPendulum(rapier, LENGTH_M, theta0, GRAVITY);
    expect(pendulum.angle).toBeCloseTo(theta0, 6);
    pendulum.dispose();
  });

  it("小さい振れ角では単振動の解 θ0·cos(ωt) に近い", () => {
    const theta0 = (5 * Math.PI) / 180;
    const omega = Math.sqrt(GRAVITY / LENGTH_M);
    const pendulum = new RapierPendulum(rapier, LENGTH_M, theta0, GRAVITY);
    for (let i = 1; i <= 120; i++) {
      pendulum.step();
      const expected = theta0 * Math.cos(omega * i * TIME_STEP);
      expect(Math.abs(pendulum.angle - expected)).toBeLessThan(theta0 * 0.05);
    }
    pendulum.dispose();
  });

  it("振れ角が負でも左右対称に振れる", () => {
    const theta0 = (10 * Math.PI) / 180;
    const right = new RapierPendulum(rapier, LENGTH_M, theta0, GRAVITY);
    const left = new RapierPendulum(rapier, LENGTH_M, -theta0, GRAVITY);
    for (let i = 0; i < 30; i++) {
      right.step();
      left.step();
    }
    expect(left.angle).toBeCloseTo(-right.angle, 6);
    right.dispose();
    left.dispose();
  });
});
