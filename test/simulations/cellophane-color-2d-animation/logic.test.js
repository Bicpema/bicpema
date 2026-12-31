import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import {
  afterColorCalculate,
  isMathReady
} from "../../../vite/simulations/cellophane-color-2d-animation/ts/color-calculation.js";
import { drawSimulation } from "../../../vite/simulations/cellophane-color-2d-animation/ts/logic.js";
import { state } from "../../../vite/simulations/cellophane-color-2d-animation/ts/state.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock(
  "../../../vite/simulations/cellophane-color-2d-animation/ts/color-calculation.js",
  () => ({
    isMathReady: vi.fn(),
    afterColorCalculate: vi.fn()
  })
);
vi.mock(
  "../../../vite/simulations/cellophane-color-2d-animation/ts/preparation.js",
  () => ({
    prenormal: vi.fn(),
    colabNum1_normal: vi.fn(),
    colabNum2_normal: vi.fn()
  })
);
vi.mock(
  "../../../vite/simulations/cellophane-color-2d-animation/ts/graph.js",
  () => ({
    drawSpectrumGraph: vi.fn()
  })
);

const s = /** @type {any} */ (state);
const table = (/** @type {number[]} */ values) => ({
  getColumn: () => values,
  getRowCount: () => values.length
});

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(isMathReady).mockReturnValue(true);
  vi.stubGlobal("document", { getElementById: () => ({ style: {} }) });
  Object.assign(s, {
    optRadio: element("セロハンテープ"),
    lineradio: element("補助線なし"),
    dTable: table([1, 2]),
    dTableOPP: table([3, 4, 5]),
    colabNum: 2,
    preValue: null
  });
});

/**
 * 1フレーム描画する。
 * @returns {any} p5のモック
 */
function draw() {
  const p = recorderP5();
  p.select = () => element("90");
  drawSimulation(p);
  return p;
}

describe("描画の条件", () => {
  it("数学ライブラリの読み込み前は描画しない", () => {
    vi.mocked(isMathReady).mockReturnValue(false);

    draw();

    expect(afterColorCalculate).not.toHaveBeenCalled();
  });

  it.each([
    ["セロハンテープ", [1, 2]],
    ["OPPフィルム", [3, 4, 5]]
  ])("素材を%sに切り替えると、光路差のデータを差し替える", (material, data) => {
    s.optRadio.value(material);

    draw();

    expect(state.dArr).toEqual(data);
    expect(state.dRowNum).toBe(data.length);
    expect(state.preValue).toBe(material);
  });

  it("素材が変わらなければ、データを読み直さない", () => {
    s.preValue = "セロハンテープ";
    s.dArr = [];

    draw();

    expect(state.dArr).toEqual([]);
  });
});

describe("補助線", () => {
  it("表示しない設定では描かない", () => {
    expect(draw().argsOf("line")).toEqual([]);
  });

  it("基準線と、各組の向きに回転した線を描く", () => {
    s.lineradio.value("補助線あり");

    const p = draw();

    expect(p.argsOf("line")).toHaveLength(3);
    expect(p.argsOf("rotateZ")).toEqual([[Math.PI / 2], [Math.PI / 2]]);
  });
});
