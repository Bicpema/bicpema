import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawOscilloscope } from "../../../vite/simulations/oscilloscope/ts/logic.js";
import { state } from "../../../vite/simulations/oscilloscope/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/grid.js", () => ({ drawGrid: vi.fn() }));

beforeEach(() => {
  Object.assign(state, {
    audioStarted: false,
    micError: false,
    micDisconnected: false,
    displayMode: "waveform",
    waveform: new Float32Array(0),
    spectrum: new Uint8Array(0)
  });
});

describe("案内メッセージ", () => {
  it.each([
    [{}, "左下の「音の入力開始」をクリックしてください"],
    [{ audioStarted: true }, "マイク入力を可視化しています"],
    [{ micError: true }, "マイクを使用できません"],
    [{ micDisconnected: true }, "マイクが切断されました"]
  ])("状態 %o に応じて表示する", (values, message) => {
    Object.assign(state, values);
    const p = recorderP5();

    drawOscilloscope(p);

    expect(p.texts()[0]).toContain(message);
    expect(p.argsOf("vertex")).toEqual([]);
  });
});

describe("信号の表示", () => {
  it("波形は振幅0を画面の中央に描く", () => {
    state.waveform = new Float32Array([0, 0.5, -0.5]);
    const p = recorderP5({ width: 1000, height: 600 });

    drawOscilloscope(p);

    const [zero, plus, minus] = p
      .argsOf("vertex")
      .map((/** @type {number[]} */ v) => v[1]);
    expect(zero).toBeCloseTo(300);
    expect(Math.abs(plus - zero)).toBeCloseTo(150);
    expect(minus - zero).toBeCloseTo(zero - plus);
  });

  it("スペクトルは強いほど上に描く", () => {
    state.displayMode = "spectrum";
    state.spectrum = new Uint8Array([0, 255]);
    const p = recorderP5({ width: 1000, height: 600 });

    drawOscilloscope(p);

    const [weak, strong] = p
      .argsOf("vertex")
      .map((/** @type {number[]} */ v) => v[1]);
    expect(strong).toBeLessThan(weak);
  });
});
