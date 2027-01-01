// dashed-line.jsは点線の描画専用のファイルです。

import type p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

/** 点の座標 [x, y] */
type Point = [number, number];

/** 点線の色（白。初回描画時に生成して使い回す） */
let dashedLineColor: p5.Color | null = null;

/**
 * 線分のうち、1つの軸の座標が0以上max以下の部分を切り取る。
 * @param from - 始点
 * @param to - 終点
 * @param axis - 切り取る軸（0: x、1: y）
 * @param max - 座標の上限
 * @returns 切り取った線分。範囲内に線がなければnull
 */
function clipAxis(
  from: Point,
  to: Point,
  axis: 0 | 1,
  max: number
): [Point, Point] | null {
  const a = from[axis];
  const b = to[axis];
  if ((a < 0 && b < 0) || (a > max && b > max)) return null;
  const other = axis === 0 ? 1 : 0;
  /**
   * 範囲外の端点を、境界上の点に置き換える。
   * @param point - 対象の端点
   * @param base - もう一方の端点
   * @returns 範囲内の端点
   */
  const clip = (point: Point, base: Point): Point => {
    const bound = Math.min(Math.max(point[axis], 0), max);
    if (bound === point[axis]) return point;
    const ratio = (bound - base[axis]) / (point[axis] - base[axis]);
    const crossing = base[other] + (point[other] - base[other]) * ratio;
    return axis === 0 ? [bound, crossing] : [crossing, bound];
  };
  return [clip(from, to), clip(to, from)];
}

/**
 * 線分のうち、キャンバスに収まる部分を切り取る。
 * @param from - 始点
 * @param to - 終点
 * @param width - キャンバスの幅
 * @param height - キャンバスの高さ
 * @returns 切り取った線分。キャンバス内に線がなければnull
 */
export function clipToCanvas(
  from: Point,
  to: Point,
  width: number,
  height: number
): [Point, Point] | null {
  const clipped = clipAxis(from, to, 0, width);
  return clipped && clipAxis(...clipped, 1, height);
}

/**
 * 2点間に点線を描画する。物体がレンズに近いと線が画面外へ極端に長く伸び、
 * 描画が終わらなくなるため、キャンバスに収まる部分だけを描画する。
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
  const clipped = clipToCanvas([aX, aY], [bX, bY], p.width, p.height);
  if (!clipped) return;
  dashedLineColor ??= p.color(255);
  drawDashedLine(p, ...clipped[0], ...clipped[1], dashedLineColor, {
    weight: 1,
    dashLength: 5,
    gapLength: 5
  });
}
