import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import { MIN_INITIAL_VELOCITY, MAX_INITIAL_VELOCITY } from "./constants.js";

/**
 * 初速度入力の値が変更されたときの処理
 */
export function onVelocityChange() {
  let newVelocity = parseFloat(String(state.velocityInput!.value()));
  if (Number.isNaN(newVelocity) || newVelocity < MIN_INITIAL_VELOCITY) {
    newVelocity = MIN_INITIAL_VELOCITY;
    state.velocityInput!.value(MIN_INITIAL_VELOCITY);
  } else if (newVelocity > MAX_INITIAL_VELOCITY) {
    newVelocity = MAX_INITIAL_VELOCITY;
    state.velocityInput!.value(MAX_INITIAL_VELOCITY);
  }
  if (!state.ball!.isMoving) {
    state.ball!.reset(newVelocity);
  }
}

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  const newVelocity = parseFloat(String(state.velocityInput!.value()));
  state.ball!.reset(newVelocity);
  state.playPauseButton!.html(iconLabelHtml("play-fill", "開始"));
}

/**
 * 開始/一時停止ボタンが押されたときの処理
 */
export function onPlayPause() {
  if (state.ball!.isMoving) {
    state.ball!.stop();
    state.playPauseButton!.html(iconLabelHtml("play-fill", "再開"));
  } else {
    if (state.ball!.height <= 0 && state.ball!.time > 0) {
      state.ball!.reset(parseFloat(String(state.velocityInput!.value())));
    }
    state.ball!.start();
    state.playPauseButton!.html(iconLabelHtml("pause-fill", "一時停止"));
  }
}

/**
 * 入力中の値が、確定を待たずに反映できる範囲内の数値かを返す。
 * 入力途中の値は範囲外になることがあるため、入力欄は書き換えない。
 * @param value - 入力欄の値
 * @param min - 下限
 * @param max - 上限
 * @returns 範囲内の数値ならtrue
 */
function isInRange(value: unknown, min: number, max: number) {
  const number = parseFloat(String(value));
  return number >= min && number <= max;
}

/**
 * 初速度の入力中の処理。範囲内の値だけを反映する。
 */
export function onVelocityInput() {
  if (
    isInRange(
      state.velocityInput!.value(),
      MIN_INITIAL_VELOCITY,
      MAX_INITIAL_VELOCITY
    )
  ) {
    onVelocityChange();
  }
}
