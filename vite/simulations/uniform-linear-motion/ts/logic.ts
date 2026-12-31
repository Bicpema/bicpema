import type p5 from "p5";
import {
  PX_PER_DISTANCE_UNIT,
  SCALE_MINOR_TICK_INTERVAL,
  SCALE_MAJOR_TICK_LINE_END_OFFSET,
  SCALE_MINOR_TICK_LINE_END_OFFSET,
  SCALE_LABEL_OFFSET
} from "./constants.js";

/**
 * スケールの表示をする。
 *
 * @param p - p5インスタンス
 * @param x - スケールのx座標
 * @param y - スケールのy座標
 * @param w - スケールの幅
 * @param h - スケールの高さ
 */
export function drawScale(p: p5, x: number, y: number, w: number, h: number) {
  p.fill(255);
  p.rect(x, y - h, w, h);
  p.fill(0);
  p.stroke(0);
  p.strokeWeight(1);
  for (let i = 0; i <= w; i += SCALE_MINOR_TICK_INTERVAL) {
    if (i % PX_PER_DISTANCE_UNIT === 0) {
      p.line(i, y - h, i, y - SCALE_MAJOR_TICK_LINE_END_OFFSET);
      p.text(i / PX_PER_DISTANCE_UNIT, i, y - SCALE_LABEL_OFFSET);
    } else {
      p.line(i, y - h, i, y - SCALE_MINOR_TICK_LINE_END_OFFSET);
    }
  }
}
