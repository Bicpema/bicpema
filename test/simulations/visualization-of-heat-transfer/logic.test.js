import { describe, it, expect, vi, beforeEach } from "vitest";
import { drawSimulation } from "../../../vite/simulations/visualization-of-heat-transfer/ts/logic.js";
import { resetState } from "../../../vite/simulations/visualization-of-heat-transfer/ts/init.js";
import { state } from "../../../vite/simulations/visualization-of-heat-transfer/ts/state.js";

/** ラジオボタンの選択値 */
const radios = vi.hoisted(() => new Map());

vi.mock("@bicpema/lib/utils/dom.js", () => ({
  getCheckedRadioValue: (/** @type {string} */ name) => radios.get(name) ?? null
}));

// グラフの描画はこのテストの対象外のため、Chart.jsとDOMに依存するモジュールを差し替える
vi.mock(
  "../../../vite/simulations/visualization-of-heat-transfer/ts/graph.js",
  () => ({ updateTemperatureGraph: () => undefined })
);

/**
 * 指定した値以外の呼び出しを何もしない関数にしたp5のモック
 * @param {Record<string, any>} values - 使う値と関数
 */
function mockP(values) {
  return /** @type {any} */ (
    new Proxy(values, {
      get: (target, key) =>
        key in target ? target[String(key)] : () => undefined
    })
  );
}

const p = mockP({
  width: 1000,
  height: 600,
  sqrt: Math.sqrt,
  max: Math.max,
  random: () => 0,
  constrain: (
    /** @type {number} */ value,
    /** @type {number} */ min,
    /** @type {number} */ max
  ) => Math.max(min, Math.min(max, value)),
  color: () => null,
  lerpColor: () => null,
  drawingContext: { setLineDash: () => undefined }
});

beforeEach(() => {
  radios.set("contact", "0");
  resetState();
});

describe("接触中の温度", () => {
  it("2物体の温度は平衡温度に近づく", () => {
    // 温度は経過時間だけで決まるため、十分に時間が経過した直前から1回進める
    state.t = 2999;
    drawSimulation(p);

    expect(state.Thot).toBeCloseTo(state.Teq, 0);
    expect(state.Tcold).toBeCloseTo(state.Teq, 0);
  });

  it("接触前に戻すと初期温度になる", () => {
    for (let i = 0; i < 100; i++) drawSimulation(p);
    radios.set("contact", "1");
    drawSimulation(p);

    expect([state.Thot, state.Tcold]).toEqual([state.Thot0, state.Tcold0]);
  });
});
