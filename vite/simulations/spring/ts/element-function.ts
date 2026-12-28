// element-function.tsは仮想DOMメソッド管理専用のファイルです。

import p5 from "p5";
import { state } from "./state.js";
import { initValue } from "./init.js";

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
