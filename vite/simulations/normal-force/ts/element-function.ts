// element-function.jsは仮想DOMメソッド管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { initSettings, materialSet } from "./init.js";
import { readValidValue, normalizeValue } from "./input.js";
import { SLOPE_ANGLE_RANGE, WEIGHT_RANGE, GRAVITY_RANGE } from "./constants.js";

// これらのハンドラーはinitSettings()でのイベント登録以降にのみ呼ばれるため、
// state.material / state.startButton / state.stopButtonはnullになりえない。

/** 表示パターンを1（重力・鉛直抗力・水平抗力を分解表示）に切り替える。 */
export function sortButtonAction1() {
  state.material!.sort = 1;
}

/** 表示パターンを2（重力・分力・合成過程を表示）に切り替える。 */
export function sortButtonAction2() {
  state.material!.sort = 2;
}

/** 表示パターンを3（重力のみ表示）に切り替える。 */
export function sortButtonAction3() {
  state.material!.sort = 3;
}

/** 開始ボタンが押されたときの処理。 */
export function onStartClick() {
  state.clickedCount = true;
  state.resetCount = false;
  state.startButton!.hide();
  state.stopButton!.show();
}

/** 一時停止ボタンが押されたときの処理。 */
export function onStopClick() {
  state.clickedCount = false;
  state.startButton!.show();
  state.stopButton!.hide();
}

/**
 * リセットボタンが押されたときの処理。
 * @param p - p5インスタンス
 */
export function resetButtonAction(p: p5) {
  initSettings(p);
  materialSet(p);
  state.clickedCount = false;
  state.resetCount = true;
  state.startButton!.show();
  state.stopButton!.hide();
}

/** 坂の角度の入力中の処理。範囲内の値だけを反映する。 */
export function onSlopeAngleInput() {
  const value = readValidValue(state.slopeAngleButton!, SLOPE_ANGLE_RANGE);
  if (value !== null) state.slopeAngle = value;
}

/** 坂の角度が確定したときの処理。許容範囲内へ補正する。 */
export function onSlopeAngleChange() {
  state.slopeAngle = normalizeValue(state.slopeAngleButton!, SLOPE_ANGLE_RANGE);
}

/** 質量の入力中の処理。範囲内の値だけを反映する。 */
export function onWeightInput() {
  const value = readValidValue(state.weightButton!, WEIGHT_RANGE);
  if (value !== null) state.weight = value;
}

/** 質量が確定したときの処理。許容範囲内へ補正する。 */
export function onWeightChange() {
  state.weight = normalizeValue(state.weightButton!, WEIGHT_RANGE);
}

/** 重力加速度の入力中の処理。範囲内の値だけを反映する。 */
export function onGravityInput() {
  const value = readValidValue(state.gravityButton!, GRAVITY_RANGE);
  if (value !== null) state.gravity = value;
}

/** 重力加速度が確定したときの処理。許容範囲内へ補正する。 */
export function onGravityChange() {
  state.gravity = normalizeValue(state.gravityButton!, GRAVITY_RANGE);
}
