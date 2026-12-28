import { computeImageDistance } from "@bicpema/lib/physics/optics.js";

// このシミュレーションの像までの距離 b は虚像を正とする。共通関数（実像が正）とは
// 符号が逆で、像が無限遠のときは null ではなく Infinity を返す。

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
