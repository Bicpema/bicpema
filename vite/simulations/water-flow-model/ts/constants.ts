// constants.ts は本シミュレーション内で共有する定数を管理するファイルです。

/** 電源の電圧の範囲と初期値 (V) */
export const VOLTAGE = { min: 0, max: 12, initial: 6 } as const;
/** 抵抗値の範囲 (Ω) */
export const RESISTANCE = { min: 10, max: 50 } as const;
/** 抵抗R1の初期値 (Ω) */
export const INITIAL_RESISTANCE_1 = 20;
/** 抵抗R2の初期値 (Ω) */
export const INITIAL_RESISTANCE_2 = 30;
/** I-Vグラフの軸の最大値。最大の電圧 (12 V) と電流 (2.4 A) の点が端で欠けないよう、余裕を持たせる */
export const GRAPH_MAX = { voltage: 14, current: 2.8 } as const;

/** 電圧を表す色 */
export const VOLTAGE_COLOR = [200, 40, 40] as const;
/** 電流を表す色 */
export const CURRENT_COLOR = [0, 80, 190] as const;
/** 抵抗を表す色 */
export const RESISTANCE_COLOR = [0, 110, 60] as const;
/** 水の色 */
export const WATER_COLOR = [90, 175, 240] as const;
/** 水路の壁の色 */
export const WALL_COLOR = [110, 110, 110] as const;
/** 文字と回路の線の色 */
export const TEXT_COLOR = [40, 40, 40] as const;

/** 文字の大きさ */
export const FONT_SIZE = 17;
