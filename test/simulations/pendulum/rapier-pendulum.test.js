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

  it("setAngleで指定した角度へ移動し、速度が0になって静止状態から振れ始める", () => {
    const pendulum = new RapierPendulum(rapier, LENGTH_M, 0.2, GRAVITY);
    for (let i = 0; i < 20; i++) pendulum.step();
    const target = -0.3;
    pendulum.setAngle(target);
    expect(pendulum.angle).toBeCloseTo(target, 6);
    pendulum.step();
    // 静止状態から重力で鉛直方向（角度0）へ向かう
    expect(pendulum.angle).toBeGreaterThan(target);
    pendulum.dispose();
  });

  it("setPositionで紐の長さ未満の位置へ移動すると、紐がたるんだまま位置が保たれる", () => {
    const pendulum = new RapierPendulum(rapier, LENGTH_M, 0.2, GRAVITY);
    pendulum.setPosition(0.02, 0.03);
    const { x, y } = pendulum.position;
    expect(x).toBeCloseTo(0.02, 6);
    expect(y).toBeCloseTo(0.03, 6);
    pendulum.dispose();
  });

  it("たるんだ状態から離すと自由落下し、紐が張ったあとは紐の長さを超えない", () => {
    const pendulum = new RapierPendulum(rapier, LENGTH_M, 0.2, GRAVITY);
    pendulum.setPosition(0, -0.05);
    for (let i = 0; i < 120; i++) {
      pendulum.step();
      const { x, y } = pendulum.position;
      expect(Math.hypot(x, y)).toBeLessThan(LENGTH_M * 1.02);
    }
    pendulum.dispose();
  });

  it("setPositionは紐の長さを超える位置を、紐が張る位置へ補正する", () => {
    const pendulum = new RapierPendulum(rapier, LENGTH_M, 0.2, GRAVITY);
    pendulum.setPosition(0.3, 0.4);
    const { x, y } = pendulum.position;
    expect(Math.hypot(x, y)).toBeCloseTo(LENGTH_M, 6);
    expect(pendulum.angle).toBeCloseTo(Math.atan2(0.3, 0.4), 6);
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
