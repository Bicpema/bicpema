import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import * as animation from "../../../vite/simulations/refraction/ts/animation-mode.js";
import * as animationMax from "../../../vite/simulations/refraction/ts/animation-max-mode.js";
import * as line from "../../../vite/simulations/refraction/ts/line-mode.js";
import * as lineMax from "../../../vite/simulations/refraction/ts/line-max-mode.js";
import { drawSimulation } from "../../../vite/simulations/refraction/ts/logic.js";
import { state } from "../../../vite/simulations/refraction/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("../../../vite/simulations/refraction/ts/animation-mode.js", () => ({
  animationRays: vi.fn(),
  animationBackgroundSetting: vi.fn(),
  animationOperation: vi.fn(),
  animationCalculate: vi.fn()
}));
vi.mock(
  "../../../vite/simulations/refraction/ts/animation-max-mode.js",
  () => ({
    animationMaxRays: vi.fn(),
    animationMaxBackgroundSetting: vi.fn(),
    animationMaxOperation: vi.fn(),
    animationMaxCalculate: vi.fn()
  })
);
vi.mock("../../../vite/simulations/refraction/ts/line-mode.js", () => ({
  lineRays: vi.fn(),
  lineBackgroundSetting: vi.fn(),
  lineOperation: vi.fn(),
  lineCalculate: vi.fn()
}));
vi.mock("../../../vite/simulations/refraction/ts/line-max-mode.js", () => ({
  lineMaxRays: vi.fn(),
  lineMaxBackgroundSetting: vi.fn(),
  lineMaxOperation: vi.fn(),
  lineMaxCalculate: vi.fn()
}));

const MODES = {
  animation: animation.animationCalculate,
  animationMax: animationMax.animationMaxCalculate,
  line: line.lineCalculate,
  lineMax: lineMax.lineMaxCalculate
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("表示モード", () => {
  it.each(Object.keys(MODES))("%sモードの処理だけを実行する", (mode) => {
    state.simulationMode = mode;

    drawSimulation(recorderP5());

    for (const [name, calculate] of Object.entries(MODES)) {
      expect(vi.mocked(calculate).mock.calls.length).toBe(
        name === mode ? 1 : 0
      );
    }
  });

  it("4つのモードのタブを表示し、光源を回転角だけ傾ける", () => {
    state.lightRotateTheta = 30;
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toEqual(["animation", "animationMax", "line", "lineMax"]);
    expect(p.argsOf("rotate")[0][0]).toBeCloseTo(Math.PI / 6);
  });
});
