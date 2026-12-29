// constants.ts は入力欄の許容範囲を管理するファイルです。

import type { InputRange } from "./input.js";
import {
  SLOPE_ANGLE_MIN,
  SLOPE_ANGLE_MAX,
  WEIGHT_MIN,
  WEIGHT_MAX,
  GRAVITY_MIN,
  GRAVITY_MAX
} from "./state.js";

/** 坂の角度の許容範囲 (°) */
export const SLOPE_ANGLE_RANGE: InputRange = {
  min: SLOPE_ANGLE_MIN,
  max: SLOPE_ANGLE_MAX
};

/** 質量の許容範囲 (kg) */
export const WEIGHT_RANGE: InputRange = { min: WEIGHT_MIN, max: WEIGHT_MAX };

/** 重力加速度の許容範囲 (m/s²) */
export const GRAVITY_RANGE: InputRange = { min: GRAVITY_MIN, max: GRAVITY_MAX };
