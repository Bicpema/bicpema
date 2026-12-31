import { describe, it, expect, vi, afterAll, beforeEach } from "vitest";
import { addGraphPoint } from "../../../vite/simulations/spring/ts/graph.js";
import { drawSimulation } from "../../../vite/simulations/spring/ts/logic.js";
import { state } from "../../../vite/simulations/spring/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("../../../vite/simulations/spring/ts/graph.js", () => ({
  addGraphPoint: vi.fn()
}));

beforeEach(() => {
  state.spring1 = /** @type {any} */ ({
    amplitude: 100,
    displacement: -50,
    draw: vi.fn()
  });
  state.spring2 = /** @type {any} */ ({
    amplitude: 100,
    displacement: 30,
    draw: vi.fn()
  });
  state.count = 0;
  state.clickedCount = false;
});

describe("ばね振り子の記録", () => {
  it("再生中は6フレームごとに、つり合いの位置からの変位を記録する", () => {
    const p = recorderP5({ height: 600 });
    drawSimulation(p);
    expect(state.count).toBe(0);

    state.clickedCount = true;
    for (let i = 0; i < 12; i++) drawSimulation(p);

    expect(vi.mocked(addGraphPoint).mock.calls).toEqual([
      [0.1, [50, -30]],
      [0.2, [50, -30]]
    ]);
  });
});
