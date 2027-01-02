// label.ts は文字の描画を共通化するファイルです。

import type p5 from "p5";
import { TEXT_COLOR } from "./constants.js";

/**
 * 文字を描画する。
 * @param p - p5インスタンス
 * @param text - 文字
 * @param x - x座標
 * @param y - 中心のy座標
 * @param style - 文字の見た目
 * - `size`: 大きさ（省略時: 14）
 * - `color`: 色（省略時: 黒）
 * - `align`: 水平方向の揃え（省略時: 左揃え）
 */
export function drawLabel(
  p: p5,
  text: string,
  x: number,
  y: number,
  {
    size = 14,
    color = [TEXT_COLOR, TEXT_COLOR, TEXT_COLOR],
    align = p.LEFT
  }: {
    size?: number;
    color?: readonly [number, number, number];
    align?: typeof p.LEFT | typeof p.CENTER | typeof p.RIGHT;
  } = {}
) {
  p.noStroke();
  p.fill(...color);
  p.textSize(size);
  p.textAlign(align, p.CENTER);
  p.text(text, x, y);
}
