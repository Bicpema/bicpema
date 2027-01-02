// constants.ts は本シミュレーション内で共有する定数を管理するファイルです。
// 長さの単位は、幅を1000とした仮想キャンバス上のpxです。

/** フレームレート */
export const FPS = 60;
/** 仮想キャンバスの幅 */
export const V_W = 1000;
/** 仮想キャンバスの高さ（16:9） */
export const V_H = (V_W * 9) / 16;

/** 棒磁石の長さ */
export const MAGNET_LENGTH = 160;
/** 棒磁石の幅 */
export const MAGNET_WIDTH = 44;
/** 棒磁石の中心から、磁極（点とみなす）までの距離 */
export const POLE_DISTANCE = 66;
/** 配置できる棒磁石の本数の上限 */
export const MAX_MAGNETS = 5;
/** 磁力の強さの最小値・最大値・初期値（相対値） */
export const STRENGTH_MIN = 1;
export const STRENGTH_MAX = 5;
export const DEFAULT_STRENGTH = 3;
/** 棒磁石と方位磁針の中心を、画面の端から離す距離 */
export const EDGE_MARGIN = 40;
/** 棒磁石を追加する位置の候補 */
export const ADD_POSITIONS = [
  { x: 500, y: 280 },
  { x: 250, y: 160 },
  { x: 750, y: 400 },
  { x: 250, y: 400 },
  { x: 750, y: 160 }
];

/** 回転ハンドルの、棒磁石の中心からの距離 */
export const HANDLE_DISTANCE = MAGNET_LENGTH / 2 + 34;
/** 回転ハンドルの半径 */
export const HANDLE_RADIUS = 11;
/** 方位磁針の半径 */
export const COMPASS_RADIUS = 28;
/** 方位磁針の初期位置 */
export const INITIAL_COMPASS = { x: 620, y: 120 };
/** つかめる範囲の最小の半径（画面上のpx）。小さい画面でも指で操作できる大きさにする */
export const MIN_HIT_RADIUS_PX = 20;

/** 磁力の強さ1あたりの、1つの磁極に出入りする磁力線の本数 */
export const LINES_PER_STRENGTH = 6;
/** 磁力線の向きの矢印の間隔 */
export const ARROW_INTERVAL = 150;
/** 磁力線の始点から最初の矢印までの距離 */
export const ARROW_OFFSET = 75;
/** 磁力線の向きの矢印の頭の長さ */
export const ARROW_HEAD_SIZE = 11;
/** 磁力線の向きの矢印の、頭の先端から根元までの長さ */
export const ARROW_TAIL_LENGTH = 3;

/** 背景の色 */
export const BACKGROUND_COLOR = 250;
/** N極の色 */
export const NORTH_COLOR = [200, 40, 50] as const;
/** S極の色 */
export const SOUTH_COLOR = [35, 85, 175] as const;
/** 磁力線の色 */
export const LINE_COLOR = [70, 105, 120] as const;
