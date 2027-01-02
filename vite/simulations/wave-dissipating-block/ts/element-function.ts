// element-function.ts はボタンと入力欄の処理、数値の表示をまとめるファイルです。

import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { INITIAL_TRAVEL } from "./constants.js";
import { updateGraph } from "./graph.js";
import { calculateLossRate, calculateReflectionRatio } from "./physics.js";
import { getCondition, state } from "./state.js";

/** スライダーで変える設定 */
export const SLIDERS = [
  { key: "amplitude", digits: 1 },
  { key: "wavelength", digits: 0 },
  { key: "blockWidth", digits: 0 }
] as const;

/**
 * 要素の文字列を書き換える。
 * @param id - 要素のid
 * @param text - 文字列
 */
function setText(id: string, text: string) {
  const element = document.getElementById(id);
  if (element) element.textContent = text;
}

/** 現在の設定を、数値の表とグラフに反映する。 */
export function updateResults() {
  for (const [id, hasBlocks] of [
    ["open", false],
    ["block", true]
  ] as const) {
    const condition = getCondition(hasBlocks);
    const ratio = calculateReflectionRatio(condition);
    setText(`${id}Amplitude`, (condition.amplitude * ratio).toFixed(2));
    setText(`${id}Ratio`, ratio.toFixed(2));
    setText(`${id}Loss`, `${(calculateLossRate(ratio) * 100).toFixed(0)} %`);
  }
  updateGraph();
}

/**
 * スライダーの値を設定と表示に反映する。
 * @param slider - スライダーの定義
 * @param value - スライダーの値
 */
export function onSliderInput(
  { key, digits }: (typeof SLIDERS)[number],
  value: number
) {
  state[key] = value;
  setText(`${key}Display`, `${value.toFixed(digits)} m`);
  updateResults();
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

/** 設定を保ったまま、波を最初の位置に戻して停止する。 */
export function onReset() {
  state.isPlaying = false;
  state.travel = INITIAL_TRAVEL;
  state.playPauseButton?.html(iconLabelHtml("play-fill", "開始"));
}
