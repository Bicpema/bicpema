import {
  CAMERA_DISTANCE,
  P5_FOCAL_LENGTH,
  POLARIZER_SIZE,
  POLARIZER_Z,
  PORTRAIT_FIT_RATIO
} from "./constants.js";

/**
 * セロハンを重ねたときの光路差（位相差）を計算する。
 * 1枚あたりの光路差にセロハンの枚数を掛けたもの。
 * @param sheetCount - セロハンの枚数
 * @param opdPerSheet - セロハン1枚あたりの光路差 (nm)
 * @returns 光路差 (nm)
 */
export function computeOpticalPathDifference(
  sheetCount: number,
  opdPerSheet: number
) {
  return sheetCount * opdPerSheet;
}

/**
 * 直交ニコル（偏光板をクロスに配置した状態）でのセロハンの透過率を計算する。
 * I = (1/2)(1 - cos(2π・Δ/λ))
 * @param opd - 光路差 Δ (nm)
 * @param wavelength - 波長 λ (nm)
 * @returns 透過率 (0〜1)
 */
export function computeTransmittance(opd: number, wavelength: number) {
  return 0.5 * (1 - Math.cos((opd / wavelength) * 2 * Math.PI));
}

/**
 * カメラから原点までの距離を求める。
 * 縦向きでは、2枚の偏光板の手前の端がcanvasの幅に収まる距離まで離す。
 * @param canvasWidth - canvasの幅 (px)
 * @param isPortrait - 画面が縦向きかどうか
 * @returns カメラから原点までの距離
 */
export function computeCameraDistance(
  canvasWidth: number,
  isPortrait: boolean
) {
  if (!isPortrait) return CAMERA_DISTANCE;
  const halfWidth = (canvasWidth / 2) * PORTRAIT_FIT_RATIO;
  const fitDistance =
    POLARIZER_SIZE / 2 + (POLARIZER_Z * P5_FOCAL_LENGTH) / halfWidth;
  return Math.max(CAMERA_DISTANCE, fitDistance);
}
