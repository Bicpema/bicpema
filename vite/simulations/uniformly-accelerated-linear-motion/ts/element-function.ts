import type p5 from "p5";
import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import {
  MIN_INITIAL_VELOCITY_INPUT,
  MAX_INITIAL_VELOCITY_INPUT,
  MIN_ACCELERATION_INPUT,
  MAX_ACCELERATION_INPUT
} from "./constants.js";

/**
 * 入力欄の値を範囲内へ補正し、補正した場合は入力欄の表示も書き換える。
 * 空欄は下限として扱う。
 * @param input - 入力欄
 * @param min - 下限
 * @param max - 上限
 * @returns 補正後の値
 */
function commitInput(input: p5.Element, min: number, max: number) {
  const number = parseFloat(String(input.value()));
  if (number >= min && number <= max) return number;
  const clamped = number > max ? max : min;
  input.value(clamped);
  return clamped;
}

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  const v0 = commitInput(
    state.initialVelocityInput!,
    MIN_INITIAL_VELOCITY_INPUT,
    MAX_INITIAL_VELOCITY_INPUT
  );
  const a = commitInput(
    state.accelerationInput!,
    MIN_ACCELERATION_INPUT,
    MAX_ACCELERATION_INPUT
  );
  state.car!.reset(v0, a);
  state.graph!.reset();
  state.playPauseButton!.html(iconLabelHtml("play-fill", "開始"));
}

/**
 * 再生/一時停止ボタンが押されたときの処理
 */
export function onPlayPause() {
  if (state.car!.isMoving) {
    state.car!.stop();
    state.playPauseButton!.html(iconLabelHtml("play-fill", "再開"));
  } else {
    state.car!.start();
    state.playPauseButton!.html(iconLabelHtml("pause-fill", "一時停止"));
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
    state.graph!.updateGraph();
  }
  state.graphToggleButton!.html(
    state.graphVisible
      ? iconLabelHtml("bar-chart-fill", "グラフを非表示")
      : iconLabelHtml("bar-chart-fill", "グラフを表示")
  );
}
