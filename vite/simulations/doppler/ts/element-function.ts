// element-function.ts は仮想 DOM メソッド管理専用のファイルです。

import { state } from "./state.js";
import { ORIGIN_X } from "./constants.js";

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
 * 速度入力値が変更されたときの処理。
 */
export function onSpeedInputChange() {
  const speedInput = document.getElementById("speedInput");
  if (!(speedInput instanceof HTMLInputElement)) return;
  const value = parseFloat(speedInput.value);
  if (!Number.isNaN(value)) {
    state.speedValue = Math.max(0, Math.min(1000, value));
    speedInput.value = String(state.speedValue);
  }
}
