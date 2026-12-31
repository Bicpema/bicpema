import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
// element-function.js - イベントハンドラー専用のファイルです。

import { state } from "./state.js";
import { MIN_ANGLE_DEG, MAX_ANGLE_DEG } from "./constants.js";

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  // valueInit()で生成済み・elementSelectInit()でイベント登録済みのためnullになりえない
  state.cart!.reset();
  state.tapeMarks = [];
  state.isPlaying = false;
  state.playPauseButton!.html(iconLabelHtml("play-fill", "開始"));
}

/**
 * 開始/一時停止ボタンが押されたときの処理
 */
export function onPlayPause() {
  if (state.cart!.isAtBottom) {
    // 下端に到達済みの場合はリセットして再開
    onReset();
    state.isPlaying = true;
    state.playPauseButton!.html(iconLabelHtml("pause-fill", "一時停止"));
    return;
  }
  state.isPlaying = !state.isPlaying;
  state.playPauseButton!.html(
    state.isPlaying
      ? iconLabelHtml("pause-fill", "一時停止")
      : iconLabelHtml("play-fill", "再開")
  );
}

/**
 * 角度の入力が確定したときの処理。
 * 整数の許容範囲内へ補正して入力欄に反映する。
 * @returns 補正後の角度 (度)
 */
export function onAngleChange() {
  // elementSelectInit()で取得済みのため呼び出し時点でnullになりえない
  const value = parseFloat(String(state.angleInput!.value()));
  const angle = Number.isNaN(value)
    ? MIN_ANGLE_DEG
    : Math.min(Math.max(Math.trunc(value), MIN_ANGLE_DEG), MAX_ANGLE_DEG);
  state.angleInput!.value(angle);
  return angle;
}

/**
 * 設定を適用してシミュレーションをリセットする
 */
export function applySettings() {
  const angle = onAngleChange();
  state.slopeDeg = angle;
  state.cart!.setAngle(angle);
  state.recInterval = parseFloat(String(state.intervalInput!.value()));
  onReset();
}
