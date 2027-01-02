// element-function.ts は画面の操作による状態の変更を管理するファイルです。

import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { OBSERVER_MARGIN, PX_PER_CM, V_H } from "./constants.js";
import { toWater } from "./draw.js";
import { refreshGraph } from "./graph.js";
import type { Point } from "./physics.js";
import { state } from "./state.js";

/** スライダーで変える設定 */
export const SLIDERS = [
  { key: "amplitude1", digits: 1, unit: "cm" },
  { key: "amplitude2", digits: 1, unit: "cm" },
  { key: "wavelength", digits: 0, unit: "cm" },
  { key: "frequency", digits: 1, unit: "Hz" },
  { key: "separation", digits: 0, unit: "cm" }
] as const;

/**
 * スライダーの値を設定と表示に反映する。
 * @param slider - スライダーの定義
 * @param value - スライダーの値
 */
export function onSliderInput(
  { key, digits, unit }: (typeof SLIDERS)[number],
  value: number
) {
  state.settings[key] = value;
  const display = document.getElementById(`${key}Display`);
  if (display) display.textContent = `${value.toFixed(digits)} ${unit}`;
  refreshGraph();
}

/**
 * 表示する波を切り替える。
 * @param value - ラジオボタンの値
 */
export function onViewChange(value: string) {
  state.view = value === "wave1" || value === "wave2" ? value : "sum";
}

/**
 * 観測点を動かす。水面の外には出さない。
 * @param point - 移動先（水面の中央からの距離、cm）
 */
export function moveObserver({ x, y }: Point) {
  const maxX = state.waterWidth / 2 / PX_PER_CM - OBSERVER_MARGIN;
  const maxY = V_H / 2 / PX_PER_CM - OBSERVER_MARGIN;
  state.observer.x = Math.min(maxX, Math.max(-maxX, x));
  state.observer.y = Math.min(maxY, Math.max(-maxY, y));
  refreshGraph();
}

/**
 * 水面を押した位置に観測点を移し、ドラッグを始める。
 * @param pointer - 押した位置（仮想座標）
 */
export function startDrag(pointer: Point) {
  const isOnWater =
    pointer.x >= 0 &&
    pointer.x <= state.waterWidth &&
    pointer.y >= 0 &&
    pointer.y <= V_H;
  if (!isOnWater) return;
  state.isDragging = true;
  moveObserver(toWater(pointer));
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

/** 設定と観測点を保ったまま、波が出る前の状態に戻す。 */
export function onReset() {
  state.time = 0;
  state.isPlaying = false;
  state.playPauseButton?.html(iconLabelHtml("play-fill", "開始"));
  refreshGraph();
}
