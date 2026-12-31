import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import {
  MIN_HEIGHT_INPUT,
  MAX_HEIGHT_INPUT,
  GROUND_LEVEL_HEIGHT
} from "./constants.js";

/** 空気抵抗係数の最小値 */
const DRAG_COEFFICIENT_MIN = 0;
/** 空気抵抗係数の最大値 */
const DRAG_COEFFICIENT_MAX = 2;

/**
 * 高さ入力欄の値をクランプし、範囲外だった場合は入力欄の表示も補正する
 * @param newHeight -
 * @returns クランプ後の高さ
 */
export function clampHeight(newHeight: number) {
  if (Number.isNaN(newHeight) || newHeight < MIN_HEIGHT_INPUT) {
    state.heightInput.value(MIN_HEIGHT_INPUT);
    return MIN_HEIGHT_INPUT;
  }
  if (newHeight > MAX_HEIGHT_INPUT) {
    state.heightInput.value(MAX_HEIGHT_INPUT);
    return MAX_HEIGHT_INPUT;
  }
  return newHeight;
}

/**
 * 空気抵抗係数入力欄の値をクランプし、範囲外だった場合は入力欄の表示も補正する
 * @param newDragCoefficient -
 * @returns クランプ後の空気抵抗係数
 */
export function clampDragCoefficient(newDragCoefficient: number) {
  if (
    Number.isNaN(newDragCoefficient) ||
    newDragCoefficient < DRAG_COEFFICIENT_MIN
  ) {
    state.dragCoefficientInput.value(DRAG_COEFFICIENT_MIN);
    return DRAG_COEFFICIENT_MIN;
  }
  if (newDragCoefficient > DRAG_COEFFICIENT_MAX) {
    state.dragCoefficientInput.value(DRAG_COEFFICIENT_MAX);
    return DRAG_COEFFICIENT_MAX;
  }
  return newDragCoefficient;
}

/**
 * 高さ入力の値が変更されたときの処理
 */
export function onHeightChange() {
  const newHeight = clampHeight(parseFloat(state.heightInput.value()));
  const ball = state.ball;
  if (!ball) return;
  if (!ball.isMoving) {
    ball.reset(newHeight, ball.dragCoefficient);
  }
}

/**
 * 空気抵抗係数入力の値が変更されたときの処理
 */
export function onDragCoefficientChange() {
  const newDragCoefficient = clampDragCoefficient(
    parseFloat(state.dragCoefficientInput.value())
  );
  const ball = state.ball;
  if (!ball) return;
  if (!ball.isMoving) {
    ball.reset(ball.initialHeight, newDragCoefficient);
  }
}

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  const newHeight = clampHeight(parseFloat(state.heightInput.value()));
  const newDragCoefficient = clampDragCoefficient(
    parseFloat(state.dragCoefficientInput.value())
  );
  if (!state.ball) return;
  state.ball.reset(newHeight, newDragCoefficient);
  state.playPauseButton.html(iconLabelHtml("play-fill", "開始"));
}

/**
 * 開始/一時停止ボタンが押されたときの処理
 */
export function onPlayPause() {
  const ball = state.ball;
  if (!ball) return;
  if (ball.isMoving) {
    ball.stop();
    state.playPauseButton.html(iconLabelHtml("play-fill", "再開"));
  } else {
    if (ball.height <= GROUND_LEVEL_HEIGHT) {
      return;
    }
    ball.start();
    state.playPauseButton.html(iconLabelHtml("pause-fill", "一時停止"));
  }
}

/**
 * グラフの表示/非表示を切り替える
 */
export function onToggleGraph() {
  state.graphVisible = !state.graphVisible;
  const graphDiv = document.getElementById("graph");
  if (graphDiv) {
    graphDiv.style.display = state.graphVisible ? "block" : "none";
  }
  if (state.graphVisible) {
    state.graph?.updateGraph();
  }
  state.graphToggleButton.html(
    state.graphVisible
      ? iconLabelHtml("bar-chart-fill", "グラフを非表示")
      : iconLabelHtml("bar-chart-fill", "グラフを表示")
  );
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
 * 高さの入力中の処理。範囲内の値だけを反映する。
 */
export function onHeightInput() {
  if (
    isInRange(state.heightInput.value(), MIN_HEIGHT_INPUT, MAX_HEIGHT_INPUT)
  ) {
    onHeightChange();
  }
}

/**
 * 空気抵抗係数の入力中の処理。範囲内の値だけを反映する。
 */
export function onDragCoefficientInput() {
  if (
    isInRange(
      state.dragCoefficientInput.value(),
      DRAG_COEFFICIENT_MIN,
      DRAG_COEFFICIENT_MAX
    )
  ) {
    onDragCoefficientChange();
  }
}
