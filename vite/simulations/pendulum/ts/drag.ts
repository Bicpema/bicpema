// drag.tsは、ポインタでおもりを動かす処理専用のファイルです。

import p5 from "p5";
import { state } from "./state.js";
import { onStartClick } from "./element-function.js";
import type { Ball } from "./class.js";
import { GRAB_RADIUS_RATIO, LENGTH_TO_METER_DIVISOR } from "./constants.js";

/** つかんでいるおもりと、そのパネルの支点のx座標 */
let grabbed: { ball: Ball; pivotX: number; angleInput: p5.Element } | null =
  null;

/**
 * メートルを表示ピクセルへ変換する倍率を返す。
 * @returns 表示倍率（px / m）
 */
function metersToPx() {
  return LENGTH_TO_METER_DIVISOR * state.displayScale;
}

/**
 * ポインタの位置にあるおもりをつかむ。左・右の振り子は、それぞれ1・2番目のパネルに表示される。
 * @param p - p5インスタンス
 * @returns おもりをつかんだ場合はtrue
 */
export function grabBall(p: p5) {
  const candidates = [
    { ball: state.leftPendulum!, panel: 0, angleInput: state.leftAngleInput! },
    { ball: state.rightPendulum!, panel: 1, angleInput: state.rightAngleInput! }
  ];
  for (const { ball, panel, angleInput } of candidates) {
    const pivotX = (p.width / 3) * panel + p.width / 6;
    const x = pivotX + ball.positionM.x * metersToPx();
    const y = state.pivotY + ball.positionM.y * metersToPx();
    if (p.dist(p.mouseX, p.mouseY, x, y) <= state.radi * GRAB_RADIUS_RATIO) {
      ball.held = true;
      grabbed = { ball, pivotX, angleInput };
      return true;
    }
  }
  return false;
}

/**
 * つかんでいるおもりを、ポインタの位置へ動かす（紐の長さを超える分は紐が張る位置に補正し、手前ならたるむ）。
 * @param p - p5インスタンス
 * @returns おもりをつかんでいる場合はtrue
 */
export function dragBall(p: p5) {
  if (!grabbed) return false;
  const dx = p.mouseX - grabbed.pivotX;
  const dy = p.mouseY - state.pivotY;
  grabbed.ball.setPosition(dx / metersToPx(), dy / metersToPx());
  grabbed.angleInput.value(grabbed.ball.theta0.toFixed(1));
  return true;
}

/** つかんでいるおもりを離す。停止中でも、離した時点から運動を開始する。 */
export function releaseBall() {
  if (!grabbed) return;
  grabbed.ball.held = false;
  grabbed = null;
  onStartClick();
}
