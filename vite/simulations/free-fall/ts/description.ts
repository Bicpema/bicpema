// canvasの内容をスクリーンリーダーに伝える説明文を作る。

import type { Ball } from "./ball.js";
import { GROUND_LEVEL_HEIGHT } from "./constants.js";

/**
 * 自由落下の状態を説明する文を返す。
 * 落下中は毎フレーム変わる値を含めず、停止しているときだけ測定値を含める。
 * @param ball - ボール
 * @returns 説明文
 */
export function describeFreeFall(
  ball: Pick<
    Ball,
    | "initialHeight"
    | "height"
    | "velocity"
    | "time"
    | "dragCoefficient"
    | "isMoving"
  >
) {
  const setting = `自由落下のシミュレーション。地面からの高さ${ball.initialHeight}mの位置からボールを落とします。空気抵抗係数は${ball.dragCoefficient}です。`;
  if (ball.isMoving) return `${setting}ボールは落下中です。`;
  if (ball.time === 0) return `${setting}ボールは静止しています。`;

  const measured = `経過時間は${ball.time.toFixed(2)}秒、速さは${ball.velocity.toFixed(2)}m/sです。`;
  if (ball.height <= GROUND_LEVEL_HEIGHT) {
    return `${setting}ボールは地面に到達しました。${measured}`;
  }
  return `${setting}落下を一時停止しています。${measured}`;
}
