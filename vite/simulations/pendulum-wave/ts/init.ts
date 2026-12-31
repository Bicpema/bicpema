// init.tsは初期処理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { Ball } from "./class.js";
import {
  BALL_COUNT,
  FPS,
  LENGTH_COLUMN,
  WEIGHT_IMAGE_WIDTH_DIVISOR,
  GUIDE_TEXT_SIZE_DIVISOR,
  PIVOT_Y
} from "./constants.js";

/**
 * シミュレーションそのものの設定を行います。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  p.frameRate(FPS);
  p.textSize(p.width / GUIDE_TEXT_SIZE_DIVISOR);
}

/**
 * 初期値を設定します。
 * @param p - p5インスタンス
 */
export function valueInit(p: p5) {
  if (!state.weightImage || !state.pendulumData) return;
  state.weightImage.resize(p.width / WEIGHT_IMAGE_WIDTH_DIVISOR, 0);

  state.balls = [];
  const rowCount = Math.min(BALL_COUNT, state.pendulumData.getRowCount());
  for (let i = 0; i < rowCount; i++) {
    const length = state.pendulumData.getNum(i, LENGTH_COLUMN);
    // 支点より短い長さや数値でない値は、振れ幅を計算できないため読み飛ばす
    if (length >= PIVOT_Y) {
      state.balls.push(new Ball(length, p.asin(PIVOT_Y / length)));
    }
  }

  state.count = 0;
}
