// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import type { Spring } from "./class.js";

// 仮想キャンバスの寸法
export const V_W = 1000;
export const V_H = 562;

// スケール: 1 m = 400 px
export const PX_PER_M = 400;

// 壁のレイアウト（左半分に配置）
export const WALL_X = 20;
export const WALL_W = 60;
export const WALL_TOP = 180;
export const WALL_BOTTOM = 382;
export const ATTACH_X = WALL_X + WALL_W;

// ばねの自然長・制限値（px）
// NATURAL_LENGTH = 200px = 50cm (PX_PER_M=400)
// 最大伸び: +50cm = 200px → MAX = 200 + 200 = 400px（グラフ軸上限 +50cm に一致）
// 最大縮み: -40cm = 160px → MIN = 200 - 160 = 40px（縮みすぎてばね長ゼロを防ぐ）
export const NATURAL_LENGTH = 200;
export const MIN_SPRING_LENGTH = 40;
export const MAX_SPRING_LENGTH = 400;

// ばね取り付けY座標（中央1本）
export const SPRING_Y = 281;

// グラフの表示領域（右半分。仮想座標）
export const GRAPH_PANEL = { x: 515, y: 50, width: 475, height: 460 };
// グラフの軸の範囲（±GRAPH_X_RANGE cm、±GRAPH_Y_RANGE N）
export const GRAPH_X_RANGE = 50;
export const GRAPH_Y_RANGE = 50;

export const state: {
  /** ばねの配列 */
  springs: Spring[];
  /** ばね定数スライダーの参照 */
  springConstantInput: p5.Element | null;
  /** ばね定数表示ラベルの参照 */
  springConstantDisplay: p5.Element | null;
  /** 壁（地面）画像 */
  wallImg: p5.Image | null;
} = {
  springs: [],
  springConstantInput: null,
  springConstantDisplay: null,
  wallImg: null
};
