// remocon.tsはキャンバス上に描画するリモコンの配置と当たり判定専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import {
  MIN_TOUCH_TARGET,
  REMOCON_BUTTON_X_RATIO,
  REMOCON_BUTTON_WIDTH_RATIO,
  REMOCON_RESIZE_WIDTH_DIVISOR,
  REMOCON_MIN_WIDTH,
  REMOCON_MIN_WIDTH_MAX_RATIO
} from "./constants.js";

export type RemoconName = "rotate" | "n1" | "n2";
export type RemoconDirection = "up" | "down";

/**
 * リモコン画像の表示幅を求める。
 * 幅の狭い画面ではボタンが小さくなりすぎないように下限を設け、
 * 中央の光線や角度の値に重ならないようにキャンバス幅に対する上限も設ける。
 * @param canvasWidth - キャンバスの幅
 */
export function remoconImageWidth(canvasWidth: number) {
  return Math.max(
    canvasWidth / REMOCON_RESIZE_WIDTH_DIVISOR,
    Math.min(REMOCON_MIN_WIDTH, canvasWidth * REMOCON_MIN_WIDTH_MAX_RATIO)
  );
}

/**
 * リモコンの描画位置と大きさを求める。
 * 上下のボタンの当たり判定が隣のリモコンと重ならないように、間隔を空けて配置する。
 * 回転リモコンは右下、屈折率リモコンは左端の中央（上がn2、下がn1）に置く。
 * @param p - p5インスタンス
 * @param name - リモコンの種類
 */
export function remoconRect(p: p5, name: RemoconName) {
  const image = name === "rotate" ? state.rotateRemocon : state.nRemocon;
  const width = image?.width ?? 0;
  const height = image?.height ?? 0;
  const slotHeight = Math.max(height, MIN_TOUCH_TARGET * 2);
  const centerY = {
    rotate: p.height - slotHeight / 2,
    n2: p.height / 2 - slotHeight / 2,
    n1: p.height / 2 + slotHeight / 2
  }[name];
  return {
    x: name === "rotate" ? p.width - width : 0,
    y: centerY - height / 2,
    width,
    height
  };
}

/**
 * マウス（タッチ）の位置がリモコンのボタンの当たり判定内にあるかを返す。
 * 当たり判定は、指で押せる大きさを下限とする矩形。
 * @param p - p5インスタンス
 * @param name - リモコンの種類
 * @param direction - 上ボタンか下ボタンか
 */
export function isOnRemoconButton(
  p: p5,
  name: RemoconName,
  direction: RemoconDirection
) {
  const { x, y, width, height } = remoconRect(p, name);
  const buttonWidth = Math.max(
    MIN_TOUCH_TARGET,
    width * REMOCON_BUTTON_WIDTH_RATIO
  );
  const buttonHeight = Math.max(MIN_TOUCH_TARGET, height / 2);
  // 画面の右端からはみ出さない位置にする
  const buttonCenterX = Math.min(
    x + width * REMOCON_BUTTON_X_RATIO,
    p.width - buttonWidth / 2
  );
  const centerY = y + height / 2;
  const top = direction === "up" ? centerY - buttonHeight : centerY;
  return (
    Math.abs(p.mouseX - buttonCenterX) <= buttonWidth / 2 &&
    p.mouseY >= top &&
    p.mouseY < top + buttonHeight
  );
}
