import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawSimulation } from "../../../vite/simulations/wave-machine/ts/logic.js";
import {
  state,
  MEDIUM_QUANTITY,
  CONTENT_X_OFFSET
} from "../../../vite/simulations/wave-machine/ts/state.js";
import { recorderP5 } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/red-button.js", () => ({
  drawRedButton: vi.fn()
}));
vi.mock("@bicpema/lib/components/wave-machine-stand.js", () => ({
  drawWaveMachineStand: vi.fn()
}));

const s = /** @type {any} */ (state);

beforeEach(() => {
  Object.assign(s, {
    mediums: Array.from({ length: MEDIUM_QUANTITY }, () => ({
      calculate: vi.fn(),
      display: vi.fn()
    })),
    button: { width: 80, height: 80 },
    stopper: { width: 40, height: 100 },
    stopperX: 500,
    stopperY: 100,
    buttonClickedIs: true,
    fixedIs: false,
    incidentWaves: [],
    reflectedWaves: []
  });
});

/**
 * 指定した位置を押した状態で1フレーム描画する。
 * @param {number} mouseX - ポインターのX座標
 * @param {number} mouseY - ポインターのY座標
 */
function press(mouseX, mouseY) {
  const p = recorderP5({
    width: 1200,
    height: 600,
    mouseX,
    mouseY,
    mouseIsPressed: true
  });
  drawSimulation(p);
  return p;
}

describe("ボタン", () => {
  it("押すと媒質の数だけ入射波と反射波を発生させる", () => {
    const p = press(CONTENT_X_OFFSET, 380);

    expect(state.incidentWaves).toHaveLength(MEDIUM_QUANTITY);
    expect(state.reflectedWaves).toHaveLength(MEDIUM_QUANTITY);
    expect(p.argsOf("tint")).toContainEqual([255, 200, 200, 200]);
  });

  it("ボタンの外を押しても波は発生しない", () => {
    press(600, 50);

    expect(state.incidentWaves).toEqual([]);
  });
});

describe("ストッパー", () => {
  it("ドラッグするとポインターに追従する", () => {
    press(510, 120);

    expect([state.stopperX, state.stopperY]).toEqual([490, 70]);
  });

  it("右端の媒質の位置に運ぶと固定端になる", () => {
    state.stopperX = 1190;
    state.stopperY = 300;

    press(0, 0);

    expect(state.fixedIs).toBe(true);
    expect(state.stopperX).toBeLessThan(1190);
  });
});
