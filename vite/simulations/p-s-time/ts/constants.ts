// constants.ts は本シミュレーション内で共有する定数を管理するファイルです。

/** フレームレート */
export const FPS = 60;

/** 入力欄の範囲。S波の速さの上限をP波の速さの下限より小さくし、S波が必ず遅くなるようにする */
export const INPUT_RANGES = {
  /** P波の速さ (km/s) */
  pSpeed: { min: 5, max: 8 },
  /** S波の速さ (km/s) */
  sSpeed: { min: 2, max: 4.5 }
} as const;

/** 観測点の名前 */
export const STATION_NAMES = ["A", "B", "C"] as const;

/** 断面図に表示する範囲 (km) */
export const SECTION_SIZE = { width: 200, depth: 50 } as const;
/** 震源の位置 (km) */
export const HYPOCENTER = { x: 20, depth: 30 } as const;
/** 観測点を地表に合わせる深さ (km)。これより浅い位置に動かすと地表に置く */
export const SURFACE_SNAP_DEPTH = 4;

/** 波の振動数 (Hz)。粒子の疎密と波形を見分けられる値にしている */
export const WAVE_FREQUENCY = 0.3;
/** P波の振幅 (px)。見やすくするため、実際より大きくしている */
export const P_AMPLITUDE = 7;
/** S波の振幅 (px)。P波より大きく揺れることを表す */
export const S_AMPLITUDE = 14;
/** P波の揺れが小さくなる速さを表す時定数 (秒) */
export const P_DECAY_TIME = 12;
/** S波の揺れが小さくなる速さを表す時定数 (秒) */
export const S_DECAY_TIME = 8;

/** 最後のS波が到着してから、再生を終えるまでに空ける時間 (秒) */
export const DURATION_MARGIN = 10;
/** 再生を終える時刻を切り上げる単位 (秒) */
export const DURATION_STEP = 10;
/** 1フレームで進める実時間の上限 (秒)。描画ループの再開直後に時刻が飛ばないようにする */
export const MAX_FRAME_TIME = 0.1;

/** 仮想キャンバス幅 (px)。p.scale(p.width / CANVAS_VIRTUAL_WIDTH) で実キャンバス幅に合わせる */
export const CANVAS_VIRTUAL_WIDTH = 1000;

/** P波とP波の到着を表す色 */
export const P_COLOR = [0, 90, 200] as const;
/** S波とS波の到着を表す色 */
export const S_COLOR = [205, 40, 40] as const;
/** P-S時間の範囲を塗る色 */
export const PS_BAND_COLOR = [255, 225, 130] as const;
/** P-S時間の文字の色 */
export const PS_TEXT_COLOR = [130, 80, 0] as const;
/** 文字の色 */
export const TEXT_COLOR = 30;
/** 軸・補助線の色 */
export const AXIS_COLOR = 130;
/** 地中の色 */
export const GROUND_COLOR = [243, 236, 224] as const;
/** 空の色 */
export const SKY_COLOR = [228, 241, 250] as const;
