// element-function.tsはイベントハンドラー専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { initValue } from "./init.js";
import { LENGTH_INPUT_SCALE, ANGLE_RANGE, LENGTH_RANGE } from "./constants.js";
import { readValidValue, normalizeValue } from "./input.js";
import type { Ball } from "./class.js";

/**
 * 開始ボタンが押されたときの処理
 */
export function onStartClick() {
  state.clickedCount = true;
}

/**
 * 一時停止ボタンが押されたときの処理
 */
export function onStopClick() {
  state.clickedCount = false;
}

/**
 * リセットボタンが押されたときの処理
 * @param p - p5インスタンス
 */
export function onResetClick(p: p5) {
  initValue(p);
}

/**
 * グリッド表示ボタンが押されたときの処理
 */
export function onGridClick() {
  state.gridIs = !state.gridIs;
}

/**
 * 振れ角度・紐の長さの入力中の処理。
 * 経過時間を引き継いだまま周期や振幅を変えるとおもりが瞬間移動するため、
 * 条件を変更したら両方の振り子を初期位置に戻して一時停止する。
 * 入力途中の許容範囲外の値は反映しない。
 */
export function onInputChange() {
  const settings: [Ball, p5.Element, p5.Element][] = [
    [state.leftPendulum!, state.leftAngleInput!, state.leftLengthInput!],
    [state.rightPendulum!, state.rightAngleInput!, state.rightLengthInput!]
  ];
  for (const [pendulum, angleInput, lengthInput] of settings) {
    const angle = readValidValue(angleInput, ANGLE_RANGE);
    const length = readValidValue(lengthInput, LENGTH_RANGE);
    if (angle !== null) pendulum.theta0 = angle;
    if (length !== null) pendulum.stringLength = length * LENGTH_INPUT_SCALE;
  }
  state.count = 0;
  state.clickedCount = false;
}

/**
 * 振れ角度・紐の長さが確定したときの処理。
 * 許容範囲内へ補正して入力欄に反映してから、振り子に適用する。
 */
export function onInputConfirm() {
  for (const input of [state.leftAngleInput!, state.rightAngleInput!]) {
    normalizeValue(input, ANGLE_RANGE);
  }
  for (const input of [state.leftLengthInput!, state.rightLengthInput!]) {
    normalizeValue(input, LENGTH_RANGE);
  }
  onInputChange();
}
