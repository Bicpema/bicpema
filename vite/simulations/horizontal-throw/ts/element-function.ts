import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import {
  MIN_HEIGHT_INPUT,
  MAX_HEIGHT_INPUT,
  MIN_VELOCITY_INPUT,
  MAX_VELOCITY_INPUT
} from "./constants.js";

/**
 * 初期高さ入力の値が変更されたときの処理
 */
export function onHeightChange() {
  let newHeight = parseFloat(String(state.heightInput!.value()));
  if (Number.isNaN(newHeight) || newHeight < MIN_HEIGHT_INPUT) {
    newHeight = MIN_HEIGHT_INPUT;
    state.heightInput!.value(MIN_HEIGHT_INPUT);
  } else if (newHeight > MAX_HEIGHT_INPUT) {
    newHeight = MAX_HEIGHT_INPUT;
    state.heightInput!.value(MAX_HEIGHT_INPUT);
  }
  if (!state.ball!.isMoving) {
    state.ball!.reset(
      newHeight,
      parseFloat(String(state.velocityInput!.value()))
    );
  }
}

/**
 * 初速度入力の値が変更されたときの処理
 */
export function onVelocityChange() {
  let newVelocity = parseFloat(String(state.velocityInput!.value()));
  if (Number.isNaN(newVelocity) || newVelocity < MIN_VELOCITY_INPUT) {
    newVelocity = MIN_VELOCITY_INPUT;
    state.velocityInput!.value(MIN_VELOCITY_INPUT);
  } else if (newVelocity > MAX_VELOCITY_INPUT) {
    newVelocity = MAX_VELOCITY_INPUT;
    state.velocityInput!.value(MAX_VELOCITY_INPUT);
  }
  if (!state.ball!.isMoving) {
    state.ball!.reset(
      parseFloat(String(state.heightInput!.value())),
      newVelocity
    );
  }
}

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  const newHeight = parseFloat(String(state.heightInput!.value()));
  const newVelocity = parseFloat(String(state.velocityInput!.value()));
  state.ball!.reset(newHeight, newVelocity);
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
      state.ball!.reset(
        parseFloat(String(state.heightInput!.value())),
        parseFloat(String(state.velocityInput!.value()))
      );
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
 * 初期高さの入力中の処理。範囲内の値だけを反映する。
 */
export function onHeightInput() {
  if (
    isInRange(state.heightInput!.value(), MIN_HEIGHT_INPUT, MAX_HEIGHT_INPUT)
  ) {
    onHeightChange();
  }
}

/**
 * 初速度の入力中の処理。範囲内の値だけを反映する。
 */
export function onVelocityInput() {
  if (
    isInRange(
      state.velocityInput!.value(),
      MIN_VELOCITY_INPUT,
      MAX_VELOCITY_INPUT
    )
  ) {
    onVelocityChange();
  }
}
