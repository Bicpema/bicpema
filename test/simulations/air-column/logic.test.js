import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import {
  updateWaveLayer,
  drawWave,
  drawUIContext,
  drawFormula
} from "../../../vite/simulations/air-column/ts/logic.js";
import { state } from "../../../vite/simulations/air-column/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/dashed-line.js", () => ({
  drawDashedLine: vi.fn()
}));

beforeEach(() => {
  Object.assign(state, {
    type: "closed",
    m_n: 1,
    pipeL: 400,
    pipeY: 200,
    Amp: 40,
    time: Math.PI / 2,
    waveLayer: null,
    isRunning: false
  });
});

/** 現在の波形の、左端と右端の変位の大きさ */
function endDisplacements() {
  const p = recorderP5();
  drawWave(p);
  const ys = p.argsOf("vertex").map((/** @type {number[]} */ v) => v[1] - 200);
  return [Math.abs(ys[0]), Math.abs(ys[ys.length - 1])];
}

describe("定常波の形", () => {
  it("閉管は開口端が腹、閉口端が節になる", () => {
    const [left, right] = endDisplacements();

    expect(left).toBeCloseTo(40);
    expect(right).toBeCloseTo(0);
  });

  it("開管は両端が腹になる", () => {
    state.type = "open";

    const [left, right] = endDisplacements();

    expect(left).toBeCloseTo(40);
    expect(right).toBeCloseTo(40);
  });

  it("再生中だけ時刻を進める", () => {
    drawWave(recorderP5());
    expect(state.time).toBe(Math.PI / 2);

    state.isRunning = true;
    drawWave(recorderP5());
    expect(state.time).toBeCloseTo(Math.PI / 2 + 0.05);
  });

  it("軌跡のレイヤーには振幅の範囲内の波形を重ねて描く", () => {
    const layer = recorderP5();
    state.waveLayer = layer;

    updateWaveLayer(recorderP5());

    const ys = layer.argsOf("vertex").map((/** @type {number[]} */ v) => v[1]);
    expect(layer.argsOf("beginShape")).toHaveLength(10);
    expect(Math.max(...ys)).toBeCloseTo(240);
    expect(Math.min(...ys)).toBeCloseTo(160);
  });

  it("レイヤーがなければ何もしない", () => {
    const p = recorderP5();

    updateWaveLayer(p);

    expect(p.calls).toEqual([]);
  });
});

describe("管の種類ごとのラベルと式", () => {
  it.each([
    ["closed", ["腹", "節"], "波長: λ(m) = 4L / 3"],
    ["open", ["腹", "腹"], "波長: λ(n) = 2L / 3"]
  ])("%sの管", (type, ends, formula) => {
    state.type = /** @type {any} */ (type);
    state.m_n = 3;
    const p = recorderP5();

    drawUIContext(p);
    drawFormula(p);

    expect(p.texts()).toEqual(expect.arrayContaining(["L", ...ends, formula]));
  });
});
