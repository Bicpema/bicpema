// logic.jsはシミュレーションの描画処理の入口専用のファイルです。

import type p5 from "p5";
import { readValue } from "./input.js";
import { state } from "./state.js";
import {
  CELLOPHANE_RADIUS,
  GUIDE_LINE_Z_OFFSET,
  GUIDE_LINE_HALF_LENGTH,
  ROTATE_ANGLE_RANGE
} from "./constants.js";
import {
  prenormal,
  colabNum1_normal,
  colabNum2_normal
} from "./preparation.js";
import { afterColorCalculate, isMathReady } from "./color-calculation.js";

/**
 * シミュレーションの描画と物理更新を行う（p5のdraw()から毎フレーム呼び出される）。
 * mathjsの読み込みが完了するまでは描画をスキップする。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  if (!isMathReady()) return;
  state.currentValue = state.optRadio!.value();
  state.radius = CELLOPHANE_RADIUS;
  prenormal(p);
  colabNum1_normal(p);
  colabNum2_normal(p);
  if (state.lineradio!.value() === "補助線あり") {
    checked(p);
  }
  afterColorCalculate(p);
  if (state.preValue !== state.currentValue) {
    optChanged();
    p.ellipse(0, 0, 50, 50);
  }
}

/**
 * 光路差の分散特性(セロハンテープ/OPPフィルム)が切り替わったときの処理。
 */
export function optChanged() {
  if (state.optRadio!.value() === "セロハンテープ") {
    state.dArr = state.dTable!.getColumn("d");
    state.dRowNum = state.dTable!.getRowCount();
    state.preValue = state.optRadio!.value();
  }
  if (state.optRadio!.value() === "OPPフィルム") {
    state.dArr = state.dTableOPP!.getColumn("d");
    state.dRowNum = state.dTableOPP!.getRowCount();
    state.preValue = state.optRadio!.value();
  }
}

/**
 * checkboxによって実行される補助線の記述。
 * @param p - p5インスタンス
 */
function checked(p: p5) {
  // 基準線(0°)
  p.push();
  p.translate(0, 0, GUIDE_LINE_Z_OFFSET);
  p.stroke(255, 0, 0);
  p.line(0, GUIDE_LINE_HALF_LENGTH, 0, -GUIDE_LINE_HALF_LENGTH);
  p.pop();
  for (let i = 0; i < state.colabNum; i++) {
    // colabNumが3の場合, 0,1,2 (1,2,3枚)
    const num = i + 1;
    const rotateInput = p.select("#rotateInput-" + num)!;
    p.push();
    p.rotateZ((readValue(rotateInput, ROTATE_ANGLE_RANGE) * p.PI) / 180);
    p.stroke(0, 0, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
    p.push();
    p.translate(0, 0, GUIDE_LINE_Z_OFFSET);
    p.line(0, GUIDE_LINE_HALF_LENGTH, 0, -GUIDE_LINE_HALF_LENGTH);
    p.pop();
    p.pop();
  }
}
