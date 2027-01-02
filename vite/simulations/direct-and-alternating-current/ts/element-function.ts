// element-function.ts はボタンと入力欄の処理をまとめるファイルです。

import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { refreshGraphs, resetGraphs } from "./graph.js";
import { resetTime, updateCircuits } from "./logic.js";
import { state } from "./state.js";

/** スライダーで変える設定 */
export const SLIDERS = [
  { key: "dcVoltage", id: "dcVoltage", digits: 1, unit: "V" },
  { key: "acMaxVoltage", id: "acVoltage", digits: 1, unit: "V" },
  { key: "frequency", id: "frequency", digits: 1, unit: "Hz" },
  { key: "resistance", id: "resistance", digits: 0, unit: "Ω" }
] as const;

/** 設定の変更を、停止中でも回路とグラフに反映する。 */
function applySettings() {
  updateCircuits();
  refreshGraphs();
}

/**
 * スライダーの値を設定と表示に反映する。
 * @param slider - スライダーの定義
 * @param value - スライダーの値
 */
export function onSliderInput(
  { key, id, digits, unit }: (typeof SLIDERS)[number],
  value: number
) {
  state[key] = value;
  const display = document.getElementById(`${id}Display`);
  if (display) display.textContent = `${value.toFixed(digits)} ${unit}`;
  applySettings();
}

/**
 * 光らせるものを切り替える。
 * @param value - ラジオボタンの値
 */
export function onLoadChange(value: string) {
  state.load = value === "led" ? "led" : "bulb";
  applySettings();
}

/** 開始・一時停止・再開を切り替える。 */
export function onPlayPause() {
  state.isPlaying = !state.isPlaying;
  state.playPauseButton?.html(
    state.isPlaying
      ? iconLabelHtml("pause-fill", "一時停止")
      : iconLabelHtml("play-fill", "再開")
  );
}

/** 設定を保ったまま、時間とグラフを最初に戻す。 */
export function onReset() {
  resetTime();
  resetGraphs();
  state.playPauseButton?.html(iconLabelHtml("play-fill", "開始"));
}
