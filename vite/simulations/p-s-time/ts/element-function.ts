// element-function.ts は仮想DOMメソッド管理専用のファイルです。

import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { calculateDuration } from "./physics.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/** 入力できる値の範囲 */
interface InputRange {
  /** 下限 */
  min: number;
  /** 上限 */
  max: number;
}

/**
 * 値を範囲内に収める。数値でない場合は下限にする。
 * @param value - 値
 * @param range - 範囲
 * @returns 範囲内の値
 */
export function clampToRange(value: number, { min, max }: InputRange) {
  if (Number.isNaN(value)) return min;
  return Math.min(Math.max(value, min), max);
}

/** 再生が終わりの時刻まで進んでいるかを返す。 */
function isFinished() {
  return state.time >= calculateDuration(getDistances(), state.sSpeed);
}

/** 再生状態に合わせて、開始/一時停止ボタンの表示を更新する。 */
export function updatePlayButton() {
  if (state.isPlaying) {
    state.playPauseButton.html(iconLabelHtml("pause-fill", "一時停止"));
    return;
  }
  const label = state.time === 0 || isFinished() ? "開始" : "再開";
  state.playPauseButton.html(iconLabelHtml("play-fill", label));
}

/**
 * 入力中の値を、範囲内の数値の場合だけ反映する。
 * 入力途中の値は範囲外になることがあるため、入力欄は書き換えない。
 * @param input - 入力欄（p5.Elementインスタンス）
 * @param range - 範囲
 * @param apply - 値を反映する処理
 */
export function onNumberInput(
  input: any,
  range: InputRange,
  apply: (value: number) => void
) {
  const value = parseFloat(input.value());
  if (value >= range.min && value <= range.max) {
    apply(value);
    updatePlayButton();
  }
}

/**
 * 確定した値を範囲内に収めて反映し、入力欄の表示も補正する。
 * @param input - 入力欄（p5.Elementインスタンス）
 * @param range - 範囲
 * @param apply - 値を反映する処理
 */
export function onNumberChange(
  input: any,
  range: InputRange,
  apply: (value: number) => void
) {
  const value = clampToRange(parseFloat(input.value()), range);
  input.value(value);
  apply(value);
  updatePlayButton();
}

/** 再生と一時停止を切り替える。最後まで再生した後は、最初から再生する。 */
export function onPlayPause() {
  if (!state.isPlaying && isFinished()) state.time = 0;
  state.isPlaying = !state.isPlaying;
  updatePlayButton();
}

/** 時刻を0に戻して停止する。設定値は変えない。 */
export function onReset() {
  state.time = 0;
  state.isPlaying = false;
  updatePlayButton();
}

/** グラフの表示状態に合わせて、切り替えボタンの表示を更新する。 */
export function updateGraphButton() {
  state.graphToggleButton.html(
    iconLabelHtml(
      "bar-chart-fill",
      state.graphVisible ? "グラフを非表示" : "グラフを表示"
    )
  );
}

/** グラフの表示と非表示を切り替える。 */
export function onToggleGraph() {
  state.graphVisible = !state.graphVisible;
  const graph = document.getElementById("graph");
  if (graph) graph.style.display = state.graphVisible ? "block" : "none";
  updateGraphButton();
  state.graph?.update();
}
