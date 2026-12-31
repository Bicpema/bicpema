// canvasの内容をスクリーンリーダーに伝える説明文を作る。

import type { Spring } from "./class.js";

/** ばねの組み合わせの値と呼び方 */
const COMBINATION_NAMES: Record<number, string> = {
  1: "単独",
  2: "並列",
  3: "直列"
};

/** 説明に使うばね振り子の設定 */
type SpringSetting = Pick<
  Spring,
  "combination" | "konstant" | "weight" | "amplitude"
>;

/**
 * ばね振り子1組の設定を説明する文を返す。
 * @param label - 上下の呼び方
 * @param spring - ばね振り子
 * @returns 説明文
 */
function describeOne(label: string, spring: SpringSetting) {
  return `${label}のばねは${COMBINATION_NAMES[spring.combination]}、ばね定数${spring.konstant}、質量${spring.weight}kg、振幅${spring.amplitude}mです。`;
}

/**
 * ばねの単振動の状態を説明する文を返す。おもりの位置は毎フレーム変わるため含めない。
 * @param upper - 上のばね振り子
 * @param lower - 下のばね振り子
 * @param isPlaying - 再生中かどうか
 * @returns 説明文
 */
export function describeSprings(
  upper: SpringSetting,
  lower: SpringSetting,
  isPlaying: boolean
) {
  const status = isPlaying ? "おもりは振動中です。" : "停止しています。";
  return `ばねの単振動のシミュレーション。上下2組のばね振り子を比較します。${describeOne("上", upper)}${describeOne("下", lower)}${status}`;
}
