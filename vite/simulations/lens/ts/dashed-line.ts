// dashed-line.jsは点線の描画専用のファイルです。

import type p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

/** 点線の色（白。初回描画時に生成して使い回す） */
let dashedLineColor: p5.Color | null = null;

/**
 * 2点間に点線を描画する。
 * @param p - p5インスタンス
 * @param aX - 始点のx座標
 * @param aY - 始点のy座標
 * @param bX - 終点のx座標
 * @param bY - 終点のy座標
 */
export function dashedLine(
  p: p5,
  aX: number,
  aY: number,
  bX: number,
  bY: number
) {
  dashedLineColor ??= p.color(255);
  drawDashedLine(p, aX, aY, bX, bY, dashedLineColor, {
    weight: 1,
    dashLength: 5,
    gapLength: 5
  });
}
