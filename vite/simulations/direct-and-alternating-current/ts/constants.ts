// constants.ts は描画と設定の定数をまとめるファイルです。

/** 仮想キャンバスの幅 */
export const V_W = 1000;
/** 仮想キャンバスの高さ */
export const V_H = 562.5;
/** 直流・交流それぞれの表示領域の幅 */
export const PANEL_W = V_W / 2;

/** 設定できる電圧の最大値 (V) */
export const MAX_VOLTAGE = 10;
/** 設定できる抵抗の最小値 (Ω) */
export const MIN_RESISTANCE = 5;
/** 流れる電流の最大値 (A) */
export const MAX_CURRENT = MAX_VOLTAGE / MIN_RESISTANCE;

/** 回路の導線（表示領域の左端を基準にした仮想座標） */
export const CIRCUIT = { left: 85, right: 415, top: 95, bottom: 262 } as const;

/** グラフの表示領域の上端と高さ（仮想座標） */
export const GRAPH_TOP = 298;
export const GRAPH_HEIGHT = 205;
/** グラフに一度に表示する時間 (s) */
export const GRAPH_DURATION = 10;
/** グラフに点を加える間隔 (s) */
export const GRAPH_SAMPLE_INTERVAL = 1 / 30;

/** 電圧・電流・電子・実効値の色 */
export const VOLTAGE_COLOR = "rgb(30, 100, 200)";
export const CURRENT_COLOR = "rgb(210, 60, 40)";
export const ELECTRON_COLOR = "rgb(0, 120, 110)";
export const EFFECTIVE_COLOR = "rgb(90, 90, 90)";
