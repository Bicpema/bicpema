import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/wave-machine/ts/logic.js";
import { state } from "../../../vite/simulations/wave-machine/ts/state.js";

vi.mock("@bicpema/lib/components/red-button.js", () => ({
  drawRedButton: () => undefined
}));
vi.mock("@bicpema/lib/components/wave-machine-stand.js", () => ({
  drawWaveMachineStand: () => undefined
}));

const s = /** @type {any} */ (state);
const p = /** @type {any} */ ({
  width: 1200,
  height: 600,
  mouseIsPressed: false,
  background: () => undefined,
  tint: () => undefined,
  dist: () => 1000
});

beforeEach(() => {
  s.mediums = Array.from({ length: 100 }, () => ({
    calculate: () => undefined,
    display: () => undefined
  }));
  s.stopper = { width: 100, height: 200 };
  s.button = { width: 50, height: 50 };
  s.incidentWaves = [];
  s.reflectedWaves = [];
});

describe("ストッパーの位置と端の条件", () => {
  it("右端に置くと固定端、離すと自由端になる", () => {
    s.stopperX = 1100;
    s.stopperY = 275;
    drawSimulation(p);
    expect(state.fixedIs).toBe(true);

    s.stopperX = 500;
    drawSimulation(p);
    expect(state.fixedIs).toBe(false);
  });
});
