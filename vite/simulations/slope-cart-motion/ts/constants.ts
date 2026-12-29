// constants.js はマジックナンバーを排除するための名前付き定数を管理するファイルです。

import { GRAVITY_ACCELERATION } from "@bicpema/lib/physics/constants.js";

/** 重力加速度 (m/s²) */
export const GRAVITY = GRAVITY_ACCELERATION;

/** 斜面の角度入力の下限 (度) */
export const MIN_ANGLE_DEG = 0;

/** 斜面の角度入力の上限 (度) */
export const MAX_ANGLE_DEG = 30;
