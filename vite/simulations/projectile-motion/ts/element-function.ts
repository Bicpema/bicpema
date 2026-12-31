// element-function.jsは仮想DOMメソッド管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { resetSimulationState } from "./logic.js";

/**
 * 開始ボタンがクリックされたときの処理。
 */
export function onStartClick() {
  state.clickedCount = true;
  state.resetCount = false;
  state.startButton!.hide();
  state.stopButton!.show();
}

/**
 * 一時停止ボタンがクリックされたときの処理。
 */
export function onStopClick() {
  state.clickedCount = false;
  state.startButton!.show();
  state.stopButton!.hide();
}

/**
 * リセットボタンがクリックされたときの処理。
 * @param p - p5インスタンス
 */
export function onResetButtonClick(p: p5) {
  resetSimulationState(p);
  state.clickedCount = false;
  state.resetCount = true;
  state.startButton!.show();
  state.stopButton!.hide();
}
