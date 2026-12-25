// drag.tsは、ポインタでおもりを動かす処理専用のファイルです。

import p5 from "p5";
import { state } from "./state.js";
import type { Ball } from "./class.js";
import { GRAB_RADIUS_RATIO } from "./constants.js";

/** つかんでいるおもりと、そのパネルの支点のx座標 */
let grabbed: { ball: Ball; pivotX: number; angleInput: p5.Element } | null =
  null;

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
    const length = ball.stringLength * state.displayScale;
    const x = pivotX + length * Math.sin(ball.theta);
    const y = state.pivotY + length * Math.cos(ball.theta);
    if (p.dist(p.mouseX, p.mouseY, x, y) <= state.radi * GRAB_RADIUS_RATIO) {
      ball.held = true;
      grabbed = { ball, pivotX, angleInput };
      return true;
    }
  }
  return false;
}

/**
 * つかんでいるおもりを、支点から見たポインタの向きへ動かす。
 * @param p - p5インスタンス
 * @returns おもりをつかんでいる場合はtrue
 */
export function dragBall(p: p5) {
  if (!grabbed) return false;
  const dx = p.mouseX - grabbed.pivotX;
  const dy = p.mouseY - state.pivotY;
  grabbed.ball.setAngle(Math.atan2(dx, dy));
  grabbed.angleInput.value(grabbed.ball.theta0.toFixed(1));
  return true;
}

/** つかんでいるおもりを離す。 */
export function releaseBall() {
  if (grabbed) grabbed.ball.held = false;
  grabbed = null;
}
