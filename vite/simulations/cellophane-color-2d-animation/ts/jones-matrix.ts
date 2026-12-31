// jones-matrix.jsはジョーンズ行列の生成専用のファイルです。

import type p5 from "p5";

/**
 * 回転行列R(theta)を返す。
 * @param p - p5インスタンス
 * @param theta - 回転角（ラジアン）
 * @returns 2×2の回転行列
 */
export function r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), -p.sin(theta)],
    [p.sin(theta), p.cos(theta)]
  ];
}

/**
 * 回転行列R(-theta)を返す。
 * @param p - p5インスタンス
 * @param theta - 回転角（ラジアン）
 * @returns 2×2の回転行列
 */
export function mai_r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), p.sin(theta)],
    [-p.sin(theta), p.cos(theta)]
  ];
}

/**
 * 偏光板のジョーンズマトリクスを返す。
 * @param p - p5インスタンス
 * @param theta - 偏光板の角度（ラジアン）
 * @returns 2×2のジョーンズマトリクス
 */
export function jhons(p: p5, theta: number) {
  return [
    [p.sin(theta) ** 2, -p.sin(theta) * p.cos(theta)],
    [-p.sin(theta) * p.cos(theta), p.cos(theta) ** 2]
  ];
}
