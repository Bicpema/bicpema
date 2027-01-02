// element-function.ts は設定パネルと操作ボタンの処理を管理するファイルです。

import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import {
  getCheckedRadioValue,
  setCheckedRadioByValue
} from "@bicpema/lib/utils/dom.js";
import { RESISTANCE, VOLTAGE } from "./constants.js";
import { updateIvGraph } from "./graph.js";
import type { CircuitType } from "./physics.js";
import { refreshModel, resetState, state } from "./state.js";

/** スライダーの名前（idの接頭辞）と、対応する設定・範囲 */
export const SLIDERS = [
  { name: "voltage", key: "voltage", range: VOLTAGE },
  { name: "resistance1", key: "resistance1", range: RESISTANCE },
  { name: "resistance2", key: "resistance2", range: RESISTANCE }
] as const;

/**
 * 入力値を範囲内の数値にする。
 * @param value - 入力値
 * @param range - 範囲
 * @param fallback - 数値として読めない場合の値
 * @returns 範囲内の数値
 */
export function clampInput(
  value: string,
  { min, max }: { min: number; max: number },
  fallback: number
): number {
  const number = parseFloat(value);
  return Number.isNaN(number) ? fallback : Math.min(max, Math.max(min, number));
}

/** 状態を、設定パネルとボタンの表示に反映する。 */
function syncElements(): void {
  setCheckedRadioByValue("circuitType", state.circuitType);
  for (const { name, key } of SLIDERS) {
    const input = document.getElementById(`${name}Input`) as HTMLInputElement;
    input.value = String(state[key]);
    document.getElementById(`${name}Display`)!.textContent = String(state[key]);
  }
  // 抵抗1つの回路では、使わない抵抗R2の設定を隠す
  document
    .getElementById("resistance2Row")!
    .classList.toggle("hidden", state.circuitType === "single");
}

/** 開始ボタンの文言を、状態に合わせて変える。 */
function updatePlayButton(): void {
  const button = document.getElementById("playPauseButton")!;
  const isStarted = state.flowedAreas.some((area) => area > 0);
  if (state.isRunning) {
    button.innerHTML = iconLabelHtml("pause-fill", "一時停止");
  } else {
    button.innerHTML = iconLabelHtml("play-fill", isStarted ? "再開" : "開始");
  }
}

/** 設定パネルの値を読み取り、回路に反映する。 */
export function onSettingsInput(): void {
  state.circuitType = (getCheckedRadioValue("circuitType") ??
    state.circuitType) as CircuitType;
  for (const { name, key, range } of SLIDERS) {
    const input = document.getElementById(`${name}Input`) as HTMLInputElement;
    state[key] = clampInput(input.value, range, state[key]);
  }
  refreshModel();
  syncElements();
  updateIvGraph();
}

/** 開始・一時停止・再開を切り替える。 */
export function onPlayPause(): void {
  state.isRunning = !state.isRunning;
  updatePlayButton();
}

/** 設定と水の流れを初期状態に戻す。 */
export function onReset(): void {
  resetState();
  syncElements();
  updatePlayButton();
  updateIvGraph();
}
