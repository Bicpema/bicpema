import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawFlame } from "@bicpema/lib/components/flame.js";
import { drawSimulation } from "../../../vite/simulations/first-law-of-thermodynamics/ts/logic.js";
import { state } from "../../../vite/simulations/first-law-of-thermodynamics/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/arrow.js", () => ({ drawArrow: vi.fn() }));
vi.mock("@bicpema/lib/components/flame.js", () => ({ drawFlame: vi.fn() }));

const move = vi.fn();

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(state, {
    pistonX: 300,
    pistonX_target: 400,
    gasWidth: 0,
    T0: 1.5,
    T: 1.5,
    molecules: [{ move, draw: vi.fn() }],
    step: 0,
    Q: 0,
    W: 0,
    dU: 0,
    img_flame: { width: 10, height: 10 }
  });
});

describe("定圧膨張の表示", () => {
  it("ピストンは目標位置へ近づき、気体の幅と分子も更新する", () => {
    drawSimulation(recorderP5());

    expect(state.pistonX).toBeCloseTo(305);
    expect(state.gasWidth).toBeLessThan(state.pistonX);
    expect(move).toHaveBeenCalledOnce();
  });

  it("加熱前は矢印と炎を描かない", () => {
    drawSimulation(recorderP5());

    expect(drawArrow).not.toHaveBeenCalled();
    expect(drawFlame).not.toHaveBeenCalled();
  });

  it("加熱後は熱量・仕事・内部エネルギーを表示する", () => {
    Object.assign(state, { step: 2, Q: 2, W: 2, dU: 2 });
    const p = recorderP5();

    drawSimulation(p);

    expect(p.texts()).toEqual(
      expect.arrayContaining([
        "Q = 2Q",
        "Win = -2Wout",
        "ΔU = 2ΔT",
        "2Wout",
        "ΔU"
      ])
    );
    expect(drawArrow).toHaveBeenCalledTimes(2);
    expect(drawFlame).toHaveBeenCalledOnce();
  });
});
