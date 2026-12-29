// logic.jsはシミュレーションの描画処理の入口専用のファイルです。

import { readValue } from "./input.js";
import { state } from "./state.js";
import { STAGE_HALF_SIZE, ROTATE_ANGLE_RANGE } from "./constants.js";
import {
  prenormal,
  colabNum1_normal,
  colabNum2_normal
} from "./preparation.js";
import { afterColorCalculate, isMathReady } from "./color-calculation.js";
import { drawSpectrumGraph, isChartReady } from "./graph.js";

/**
 * draw相当のメイン処理。偏光板・セロハンの描画と色計算、グラフ描画を行う。
 * Chart.js・mathjsの読み込みが完了するまでは描画をスキップする。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  if (!isMathReady() || !isChartReady()) return;
  state.currentValue = state.optRadio.value();
  state.radius = 111;
  prenormal(p);
  colabNum1_normal(p);
  colabNum2_normal(p);
  if (state.lineradio.value() === "補助線あり") {
    checked(p);
  }
  afterColorCalculate(p);
  document.getElementById("mainSpectrumGraphParent0")!.style.display = "none";
  document.getElementById("mainSpectrumGraphParent")!.style.display = "block";
  // グラフの描画
  drawSpectrumGraph();
  if (state.preValue !== state.currentValue) {
    optChanged();
    p.ellipse(0, 0, 50, 50);
  }
}

/**
 * 補助線（基準線と各組のセロハンの向きを示す線）を描画する。
 * @param p - p5インスタンス
 */
export function checked(p: p5) {
  //基準線(0°)
  p.push();
  p.translate(0, 0, -60);
  p.stroke(255, 0, 0);
  p.line(0, STAGE_HALF_SIZE, 0, -STAGE_HALF_SIZE);
  p.pop();
  for (let i = 0; i < state.colabNum!; i++) {
    //colabNumが3の場合, 0,1,2 (1,2,3枚)
    const num = i + 1;
    const rotateInput = p.select("#rotateInput-" + num)!;
    p.push();
    p.rotateZ((readValue(rotateInput, ROTATE_ANGLE_RANGE) * p.PI) / 180);
    p.stroke(0, 0, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
    p.push();
    p.translate(0, 0, -60);
    p.line(0, STAGE_HALF_SIZE, 0, -STAGE_HALF_SIZE);
    p.pop();
    p.pop();
  }
}

/**
 * 素材の選択に応じて、セロハンテープまたはOPPフィルムの厚さのデータに切り替える。
 */
export function optChanged() {
  if (state.optRadio.value() === "セロハンテープ") {
    state.dArr = state.dTable!.getColumn("d");
    state.dRowNum = state.dTable!.getRowCount();
    state.preValue = state.optRadio.value();
  }
  if (state.optRadio.value() === "OPPフィルム") {
    state.dArr = state.dTableOPP!.getColumn("d");
    state.dRowNum = state.dTableOPP!.getRowCount();
    state.preValue = state.optRadio.value();
  }
}
