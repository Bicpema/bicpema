import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawSimulation } from "../../../vite/simulations/transformer/ts/logic.js";
import { state } from "../../../vite/simulations/transformer/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

/** ラジオボタンの選択値 */
const radios = vi.hoisted(() => new Map());

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/utils/dom.js", () => ({
  getCheckedRadioValue: (/** @type {string} */ name) => radios.get(name) ?? null
}));
vi.mock("@bicpema/lib/components/transformer-core.js", () => ({
  drawTransformerCore: vi.fn()
}));
vi.mock("@bicpema/lib/components/coil.js", () => ({ drawCoil: vi.fn() }));

beforeEach(() => {
  radios.clear();
  Object.assign(state, {
    count1: 9,
    count2: 19,
    waveK: 0.05,
    omega: 0.1,
    t: 12,
    phase: true,
    isRunning: false
  });
});

/**
 * 一次側と二次側のオシロスコープの波形を、中心線からの変位で返す。
 * @param {any} p - p5のモック
 */
function waveforms(p) {
  const ys = p.argsOf("vertex").map((/** @type {number[]} */ v) => v[1] - 100);
  return [ys.slice(0, 201), ys.slice(201)];
}

describe("巻数比と電圧・電流", () => {
  it.each([true, false])(
    "二次電圧の振幅は巻数比倍になる（同位相=%s）",
    (phase) => {
      state.phase = phase;
      const p = recorderP5();

      drawSimulation(p);

      const [primary, secondary] = waveforms(p);
      const ratio = (phase ? 1 : -1) * 2;
      secondary.forEach((/** @type {number} */ y, /** @type {number} */ i) => {
        expect(y).toBeCloseTo(primary[i] * ratio);
      });
      expect(p.texts()).toEqual(
        expect.arrayContaining(["巻数：10", "巻数：20"])
      );
    }
  );

  it("二次電流の矢印の長さは巻数比の逆数倍になる", () => {
    const p = recorderP5();

    drawSimulation(p);

    const [first, second] = p
      .argsOf("quad")
      .map((/** @type {number[]} */ q) => q[2]);
    expect(second).toBeCloseTo(first / 2);
  });

  it("磁力線の向きは電流の半周期ごとに反転する", () => {
    const tip = (/** @type {number} */ t) => {
      state.t = t;
      const p = recorderP5();
      drawSimulation(p);
      return p.argsOf("triangle")[0][4];
    };

    expect(tip(10)).not.toBe(tip(40));
  });

  it("ラジオボタンの位相と速さを反映し、再生中は時刻を進める", () => {
    radios.set("phase", "false");
    radios.set("speed", "0.2");
    state.isRunning = true;

    drawSimulation(recorderP5());

    expect(state.phase).toBe(false);
    expect(state.omega).toBe(0.2);
    expect(state.t).toBe(13);
  });
});
