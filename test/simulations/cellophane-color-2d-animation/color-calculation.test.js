import { describe, it, expect, beforeAll, beforeEach } from "vitest";
import {
  beforeColorCalculate,
  afterColorCalculate
} from "../../../vite/simulations/cellophane-color-2d-animation/ts/color-calculation.js";
import {
  r_theta,
  mai_r_theta,
  jhons
} from "../../../vite/simulations/cellophane-color-2d-animation/ts/jones-matrix.js";
import { state } from "../../../vite/simulations/cellophane-color-2d-animation/ts/state.js";

const s = /** @type {any} */ (state);
const WAVELENGTHS = Array.from({ length: 371 }, (_, i) => 380 + i);

/** 入力欄の値 */
const values = new Map();
/** 要素に設定したスタイル */
const styles = new Map();

const p = /** @type {any} */ ({
  sin: Math.sin,
  cos: Math.cos,
  radians: (/** @type {number} */ degrees) => (degrees * Math.PI) / 180,
  str: String,
  select: (/** @type {string} */ selector) => ({
    value: () => values.get(selector),
    style: (/** @type {string} */ style) => styles.set(selector, style)
  })
});

/**
 * 全ての組を同じ枚数・回転角・光路差にする。
 * @param {number} count - 組数
 * @param {number} angle - 回転角（度）
 */
function setCellophanes(count, angle) {
  state.colabNum = count;
  for (let n = 1; n <= count; n++) {
    values.set(`#numInput-${n}`, "1");
    values.set(`#rotateInput-${n}`, String(angle));
    // 分散を波長と同じ値にすると、光路差50では1枚の位相差が半波長になる
    values.set("#opdInput", "50");
  }
}

/**
 * 偏光板の配置を指定して透過後の色を計算する。
 * @param {"平行ニコル配置" | "直交ニコル配置"} arrangement - 偏光板の配置
 */
function transmitted(arrangement) {
  s.polarizerSelect = { value: () => arrangement };
  afterColorCalculate(p);
  return [state.rAfter, state.gAfter, state.bAfter];
}

/** @type {number[]} */
let source;

beforeAll(async () => {
  Object.assign(s, {
    R_all: WAVELENGTHS.map(() => 1),
    osArrOrigin: WAVELENGTHS.map(() => 1),
    xLambda: WAVELENGTHS.map(() => 1),
    yLambda: WAVELENGTHS.map(() => 1),
    zLambda: WAVELENGTHS.map(() => 1),
    dArr: WAVELENGTHS,
    osArr: [],
    R_os: [],
    speyBox: [],
    xArrBefore: [],
    yArrBefore: [],
    zArrBefore: [],
    xArrAfter: [],
    yArrAfter: [],
    zArrAfter: []
  });
  await beforeColorCalculate(p);
  source = [state.rBefore, state.gBefore, state.bBefore];
});

beforeEach(() => {
  values.clear();
  state.colabNum = 0;
});

describe("透過後の色", () => {
  it("組数0では、平行ニコルは光源の色、直交ニコルは黒になる", () => {
    expect(source.some((value) => value > 0)).toBe(true);
    expect(transmitted("平行ニコル配置")).toEqual(source);
    expect(transmitted("直交ニコル配置")).toEqual([0, 0, 0]);
  });

  it("45°の半波長板1組では、偏光の向きが90°回る", () => {
    setCellophanes(1, 45);

    // 1組目の回転角は偏光板との相対角になる
    expect(transmitted("平行ニコル配置")).toEqual([0, 0, 0]);
    expect(transmitted("直交ニコル配置")).toEqual(source);
  });

  it("同じ向きの半波長板2組では、1波長分となり偏光が元に戻る", () => {
    setCellophanes(2, 45);

    expect(transmitted("平行ニコル配置")).toEqual(source);
    expect(transmitted("直交ニコル配置")).toEqual([0, 0, 0]);
  });

  it("枚数を2枚にした場合も、偏光が元に戻る", () => {
    setCellophanes(1, 45);
    values.set("#numInput-1", "2");

    expect(transmitted("平行ニコル配置")).toEqual(source);
  });

  it("軸が偏光の向きと一致する場合は、位相差があっても色が変わらない", () => {
    setCellophanes(1, 0);

    expect(transmitted("平行ニコル配置")).toEqual(source);
  });
});

/**
 * 2x2行列の積を返す。
 * @param {number[][]} x - 左の行列
 * @param {number[][]} y - 右の行列
 */
function product(x, y) {
  return x.map((row) => [0, 1].map((j) => row[0] * y[0][j] + row[1] * y[1][j]));
}

describe("ジョーンズ行列", () => {
  it("回転して逆に回転すると単位行列になる", () => {
    const result = product(r_theta(p, 0.7), mai_r_theta(p, 0.7)).flat();

    [1, 0, 0, 1].forEach((value, i) => expect(result[i]).toBeCloseTo(value));
  });

  it("偏光板の行列は2回掛けても変わらない", () => {
    const matrix = jhons(p, 0.7);
    const twice = product(matrix, matrix).flat();

    matrix.flat().forEach((value, i) => expect(twice[i]).toBeCloseTo(value));
  });
});
