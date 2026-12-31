// element-function.ts は仮想 DOM メソッド管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { ORIGIN_X, SPEED_RANGE } from "./constants.js";
import { readValidValue, normalizeValue } from "./input.js";

/**
 * 開始ボタンがクリックされたときの処理。
 */
export function startButtonFunction() {
  state.clickedCount = true;
}

/**
 * 一時停止ボタンがクリックされたときの処理。
 */
export function stopButtonFunction() {
  state.clickedCount = false;
}

/**
 * リセットボタンがクリックされたときの処理。
 */
export function resetButtonAction() {
  state.posx = ORIGIN_X;
  state.clickedCount = false;
  state.count = 0;
  state.sounds = [];
}

/**
 * 速度の入力中の処理。範囲内の値だけを反映する。
 * @param input - 速度の入力欄
 */
export function onSpeedInput(input: p5.Element) {
  const value = readValidValue(input, SPEED_RANGE);
  if (value !== null) state.speedValue = value;
}

/**
 * 速度の入力が確定したときの処理。許容範囲内へ補正して反映する。
 * @param input - 速度の入力欄
 */
export function onSpeedChange(input: p5.Element) {
  state.speedValue = normalizeValue(input, SPEED_RANGE);
}
