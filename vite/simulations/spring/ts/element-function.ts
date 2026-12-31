// element-function.tsは仮想DOMメソッド管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { initValue } from "./init.js";
import { normalizeValue } from "./input.js";
import {
  SPRING_CONSTANT_RANGE,
  MASS_RANGE,
  AMPLITUDE_RANGE
} from "./constants.js";

/**
 * 開始/一時停止ボタンが押されたときの処理。
 * 開始ボタン・一時停止ボタンの両方に割り当てられており、再生状態をトグルする。
 */
export function moveButtonAction() {
  state.clickedCount = !state.clickedCount;
}

/**
 * リセットボタンが押されたときの処理。
 * @param p - p5インスタンス
 */
export function resetButtonAction(p: p5) {
  initValue(p);
}

/**
 * ばねの入力欄を許容範囲内へ補正する。
 * 値は、次にリセットしたときに反映する。
 */
export function normalizeInputs() {
  // elCreate()で取得済みのため呼び出し時点でnullになりえない
  for (const input of [state.konstantInput1!, state.konstantInput2!]) {
    normalizeValue(input, SPRING_CONSTANT_RANGE);
  }
  for (const input of [state.weightInput1!, state.weightInput2!]) {
    normalizeValue(input, MASS_RANGE);
  }
  for (const input of [state.amplitudeInput1!, state.amplitudeInput2!]) {
    normalizeValue(input, AMPLITUDE_RANGE);
  }
}
