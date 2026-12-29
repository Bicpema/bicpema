// constants.ts は入力欄の許容範囲を管理するファイルです。

import type { InputRange } from "./input.js";

/** ばね定数の許容範囲 */
export const SPRING_CONSTANT_RANGE: InputRange = { min: 0.1, max: 100 };

/** 質量の許容範囲 (kg) */
export const MASS_RANGE: InputRange = { min: 0.1, max: 100 };

/** 振幅の許容範囲 */
export const AMPLITUDE_RANGE: InputRange = { min: 0, max: 200 };
