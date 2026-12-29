// element-function.ts は力の矢印のドラッグ操作を管理するファイルです。

import { state } from "./state.js";
import { V_W, V_H, ORIGIN_X, ORIGIN_Y, GRID_STEP } from "./constants.js";

/** 矢印の先端をつかめる距離（仮想座標） */
export const DRAG_THRESHOLD = 20;

/**
 * 値を格子に合わせたうえで、範囲内の格子点に制限する。
 * @param value - 原点からの相対座標
 * @param min - 下限
 * @param max - 上限
 * @returns 格子点の相対座標
 */
function snap(value: number, min: number, max: number) {
  const step = Math.round(value / GRID_STEP);
  return (
    Math.max(
      Math.ceil(min / GRID_STEP),
      Math.min(Math.floor(max / GRID_STEP), step)
    ) * GRID_STEP
  );
}

/**
 * 指定位置が矢印の先端付近であれば、その矢印のドラッグを開始する。
 * @param vx - 仮想座標のX
 * @param vy - 仮想座標のY
 */
export function tryStartDrag(vx: number, vy: number) {
  const x = vx - ORIGIN_X;
  const y = vy - ORIGIN_Y;
  if (Math.hypot(x - state.f1TipX, y - state.f1TipY) < DRAG_THRESHOLD) {
    state.dragging = "f1";
  } else if (Math.hypot(x - state.f2TipX, y - state.f2TipY) < DRAG_THRESHOLD) {
    state.dragging = "f2";
  }
}

/**
 * ドラッグ中の矢印の先端を移動する。
 * 先端がキャンバスの外に出るとつかみ直せないため、キャンバス内に制限する。
 * @param vx - 仮想座標のX
 * @param vy - 仮想座標のY
 */
export function applyDrag(vx: number, vy: number) {
  if (!state.dragging) return;
  const x = snap(vx - ORIGIN_X, -ORIGIN_X, V_W - ORIGIN_X);
  const y = snap(vy - ORIGIN_Y, -ORIGIN_Y, V_H - ORIGIN_Y);
  // 大きさが0の力は作らない
  if (x === 0 && y === 0) return;
  if (state.dragging === "f1") {
    state.f1TipX = x;
    state.f1TipY = y;
  } else {
    state.f2TipX = x;
    state.f2TipY = y;
  }
}
