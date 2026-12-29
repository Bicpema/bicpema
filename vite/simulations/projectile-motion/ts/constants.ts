// constants.ts は入力欄の許容範囲を管理するファイルです。

import type { InputRange } from "./input.js";

/** 初速度の許容範囲 (m/s) */
export const SPEED_RANGE: InputRange = { min: 0, max: 200 };

/** 角度の許容範囲 (°) */
export const ANGLE_RANGE: InputRange = { min: 0, max: 90 };

/** 質量の許容範囲 (kg) */
export const WEIGHT_RANGE: InputRange = { min: 0.1, max: 1000 };

/** 高さの許容範囲 (m) */
export const HEIGHT_RANGE: InputRange = { min: 0, max: 1000 };

/** 空気抵抗係数の許容範囲 */
export const DRAG_RANGE: InputRange = { min: 0, max: 100 };
