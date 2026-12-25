import { composeForces as sharedComposeForces } from "@bicpema/lib/physics/mechanics.js";

/**
 * 2つの力ベクトルの合力を計算する（力の合成）。
 * @param f1x - F1のx成分
 * @param f1y - F1のy成分
 * @param f2x - F2のx成分
 * @param f2y - F2のy成分
 * @returns 合力ベクトル
 */
export function composeForces(
  f1x: number,
  f1y: number,
  f2x: number,
  f2y: number
) {
  const { x, y } = sharedComposeForces({ x: f1x, y: f1y }, { x: f2x, y: f2y });
  return { x, y };
}

/**
 * 力ベクトルの大きさを計算する。
 * @param x - x成分（ピクセル単位）
 * @param y - y成分（ピクセル単位）
 * @param forceScale - スケール (px/N)
 * @returns 力の大きさ (N)
 */
export function computeForceMagnitude(
  x: number,
  y: number,
  forceScale: number
) {
  return Math.sqrt(x * x + y * y) / forceScale;
}

/**
 * 力ベクトルの向き（角度）を計算する。
 * 画面座標系（y下向き正）を物理座標系（y上向き正）に変換して角度を求める。
 * @param x - x成分
 * @param y - y成分（画面座標系、下向き正）
 * @returns x軸正方向を0度とした角度 (度)
 */
export function computeForceAngleDeg(x: number, y: number) {
  return (Math.atan2(-y, x) * 180) / Math.PI;
}
