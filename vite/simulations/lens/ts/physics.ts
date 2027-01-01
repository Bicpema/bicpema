import { computeImageDistance } from "@bicpema/lib/physics/optics.js";

// このシミュレーションの像までの距離 b は虚像を正とする。共通関数（実像が正）とは
// 符号が逆で、像が無限遠のときは null ではなく Infinity を返す。

/** 計算に使う物体からレンズまでの距離の下限（px） */
const MIN_OBJECT_DISTANCE = 1;

/**
 * 物体からレンズまでの距離を計算する。
 * 距離が0だと倍率（0 / 0）や光線の傾きが定まらないため、下限を設ける。
 * @param lensX - 光学台の左端からレンズまでの距離
 * @param objectX - 光学台の左端から物体までの距離
 * @returns 物体からレンズまでの距離 a
 */
export function computeObjectDistance(lensX: number, objectX: number) {
  return Math.max(lensX - objectX, MIN_OBJECT_DISTANCE);
}

/**
 * 凸レンズによる像までの距離を計算する（レンズの公式）。
 * 1/f = 1/a + 1/b を b について解いた形。
 * @param objectDistance - 物体からレンズまでの距離 a
 * @param focalLength - 焦点距離 f
 * @returns レンズから像までの距離 b
 */
export function computeConvexLensImageDistance(
  objectDistance: number,
  focalLength: number
) {
  const distance = computeImageDistance(focalLength, objectDistance);
  return distance === null ? Infinity : -distance;
}

/**
 * 凹レンズによる像までの距離を計算する（レンズの公式、発散レンズ）。
 * @param objectDistance - 物体からレンズまでの距離 a
 * @param focalLength - 焦点距離 f
 * @returns レンズから像までの距離 b
 */
export function computeConcaveLensImageDistance(
  objectDistance: number,
  focalLength: number
) {
  // 凹レンズは焦点距離を負として扱う
  const distance = computeImageDistance(-focalLength, objectDistance);
  return distance === null ? Infinity : -distance;
}

/**
 * 像の倍率を計算する。 m = b / a
 * @param imageDistance - 像までの距離 b
 * @param objectDistance - 物体までの距離 a
 * @returns 倍率
 */
export function computeMagnification(
  imageDistance: number,
  objectDistance: number
) {
  return imageDistance / objectDistance;
}
