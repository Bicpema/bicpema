// constants.ts は海岸の寸法と色の定数をまとめるファイルです。

/** 断面図の左端から護岸までの距離 (m) */
export const SEA_LENGTH = 100;
/** 護岸の幅 (m) */
export const WALL_WIDTH = 12;
/** 水深 (m) */
export const WATER_DEPTH = 5;
/** 静かな海面から、断面図の上端までの高さ (m) */
export const SKY_HEIGHT = 3.6;
/** 海底から、断面図の下端までの高さ (m) */
export const GROUND_HEIGHT = 1.2;
/** 静かな海面から、護岸の上端までの高さ (m)。反射で高くなった波（振幅の最大値の2倍）も越えない */
export const WALL_HEIGHT = 2.4;
/** 静かな海面から、消波ブロックの上端までの高さ (m) */
export const BLOCK_HEIGHT = 1.2;

/** 設定できる振幅の最大値 (m) */
export const MAX_AMPLITUDE = 1;
/** 設定できるブロックの区間の幅の最小値 (m) */
export const MIN_BLOCK_WIDTH = 4;

/** 最初の状態で、波の先端がある位置 (m) */
export const INITIAL_TRAVEL = 60;

/** 入射波・反射波・失われたエネルギーの色 */
export const INCIDENT_COLOR = "rgb(30, 100, 200)";
export const REFLECTED_COLOR = "rgb(200, 80, 20)";
export const LOST_COLOR = "rgb(150, 150, 150)";
