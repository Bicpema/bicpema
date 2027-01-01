// jones-matrix.jsはジョーンズ行列の生成専用のファイルです。

import type p5 from "p5";

/** 回転行列R(theta) */
export function r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), -p.sin(theta)],
    [p.sin(theta), p.cos(theta)]
  ];
}

/** 回転行列R(-theta) */
export function mai_r_theta(p: p5, theta: number) {
  return [
    [p.cos(theta), p.sin(theta)],
    [-p.sin(theta), p.cos(theta)]
  ];
}

/** ジョーンズマトリクス */
export function jhons(p: p5, theta: number) {
  return [
    [p.sin(theta) ** 2, -p.sin(theta) * p.cos(theta)],
    [-p.sin(theta) * p.cos(theta), p.cos(theta) ** 2]
  ];
}
