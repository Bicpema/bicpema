// constants.ts は本シミュレーション内で共有する定数を管理するファイルです。

/** フレームレート */
export const FPS = 60;
/** 仮想キャンバスの幅 */
export const V_W = 1000;
/** 仮想キャンバスの高さ（16:9） */
export const V_H = (V_W * 9) / 16;
/** 水面とグラフを左右に並べるときの、水面の幅（仮想座標） */
export const WATER_W = 600;
/** 1cmあたりの長さ（仮想座標） */
export const PX_PER_CM = 10;
/** 水面の変位を計算する格子の間隔（仮想座標）。格子の間は画像の拡大で補間する */
export const CELL_SIZE = 4;

/** 1つの波の振幅の最大値 (cm)。index.html のスライダーの上限と合わせる */
export const MAX_AMPLITUDE = 2;
/** 合成波の変位の最大値 (cm)。色の濃淡とグラフの縦軸の範囲に使う */
export const MAX_DISPLACEMENT = MAX_AMPLITUDE * 2;
/** 観測点を水面の端から離す距離 (cm) */
export const OBSERVER_MARGIN = 2;
/** 観測点の初期位置（水面の中央からの距離、cm） */
export const INITIAL_OBSERVER = { x: 6, y: -14 };

/** グラフの横軸の長さ (s) */
export const GRAPH_DURATION = 10;
/** グラフの点の間隔 (s) */
export const GRAPH_SAMPLE_INTERVAL = 0.05;

/** 変位が0の水面の色 */
export const WATER_COLOR = [60, 140, 190] as const;
/** 変位が正の最大値のときの色 */
export const CREST_COLOR = [255, 255, 255] as const;
/** 変位が負の最大値のときの色 */
export const TROUGH_COLOR = [5, 25, 70] as const;
/** 波1の色 */
export const WAVE1_COLOR = "rgb(200, 70, 0)";
/** 波2の色 */
export const WAVE2_COLOR = "rgb(0, 100, 180)";
/** 合成波の色 */
export const SUM_COLOR = "rgb(30, 30, 30)";
/** 観測点の色 */
export const OBSERVER_COLOR = "rgb(255, 215, 0)";
