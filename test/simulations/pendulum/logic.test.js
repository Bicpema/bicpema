import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/pendulum/ts/logic.js";
import { state } from "../../../vite/simulations/pendulum/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

/** 振り子の代わりのモック */
const pendulum = () =>
  /** @type {any} */ ({
    calculate: vi.fn(),
    display: vi.fn()
  });

beforeEach(() => {
  Object.assign(state, {
    leftPendulum: pendulum(),
    rightPendulum: pendulum(),
    clickedCount: false,
    gridIs: false,
    count: 0,
    radi: 20
  });
});

describe("3分割の表示", () => {
  it("左・中央には1つずつ、右には重ねて表示する", () => {
    const p = recorderP5({ width: 900, height: 600 });

    drawSimulation(p);

    const offsets = (/** @type {any} */ b) =>
      b.display.mock.calls.map((/** @type {any[]} */ c) => c[1]);
    expect(offsets(state.leftPendulum)).toEqual([0, 600]);
    expect(offsets(state.rightPendulum)).toEqual([300, 600]);
    expect(state.displayScale).toBeGreaterThan(0);
    expect(state.count).toBe(0);
    expect(p.argsOf("line")).toEqual([]);
  });

  it("グリッド線は支点を通り、再生中は時間を進める", () => {
    state.gridIs = true;
    state.clickedCount = true;
    const p = recorderP5({ width: 900, height: 600 });

    drawSimulation(p);

    expect(state.count).toBe(1);
    const lines = p.argsOf("line");
    expect(
      lines.some((/** @type {number[]} */ l) => l[1] === state.pivotY)
    ).toBe(true);
    // 各区画の中心線
    for (const x of [150, 450, 750]) {
      expect(lines).toContainEqual([x, 0, x, 600]);
    }
  });
});
