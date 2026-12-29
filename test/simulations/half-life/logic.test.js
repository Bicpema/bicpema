import { describe, it, expect } from "vitest";
import {
  drawSimulation,
  initAtoms
} from "../../../vite/simulations/half-life/ts/logic.js";
import { state } from "../../../vite/simulations/half-life/ts/state.js";

const p = /** @type {any} */ (
  new Proxy(
    { map: () => 0 },
    {
      get: (target, key) =>
        key in target ? target[/** @type {"map"} */ (key)] : () => undefined
    }
  )
);

describe("経過時間", () => {
  it("最大値を超えると0に戻り、原子を作り直す", () => {
    Object.assign(state, {
      isRunning: true,
      halfLife: 8,
      maxYears: 10,
      T: 6,
      currentTime: 0,
      N0: 16
    });
    initAtoms();
    const before = state.atoms;

    drawSimulation(p);
    expect(state.currentTime).toBe(6);
    drawSimulation(p);

    expect(state.currentTime).toBe(0);
    expect(state.atoms).toHaveLength(16);
    expect(state.atoms).not.toBe(before);
  });
});
