// constants.js は本シミュレーション内で共有する定数を管理するファイルです。

import type p5 from "p5";

/**
 * WEBGLで毎フレーム900本(RAYS_PER_COLOR × RGB3色)のRayを描画するため、
 * 60fpsでは負荷が高くなりやすく30fpsに抑えている。
 */
export const FPS = 30;

/** 入射光の表示色（CSS背景色文字列、setup()と枚数変更時で共通利用） */
export const INCIDENT_LIGHT_CSS_COLOR = "rgb(144,181,130)";

/** 描画する光線の本数（RGB各色ごと） */
export const RAYS_PER_COLOR = 300;
/** 光線のZ座標の初期分布の起点 */
export const RAY_Z_START = 150;
/** 光線のZ座標の初期分布の範囲（RAY_Z_STARTに加算する幅の合計） */
export const RAY_Z_RANGE = 300;
/** 光線が往復するZ座標の上限・下限の絶対値（これを超えると反対側へリセットする） */
export const RAY_Z_LIMIT = 150;

/** 偏光板のZ座標の絶対値（開始側は+、終了側は-） */
export const POLARIZER_Z = 100;
/** 偏光板のサイズ（一辺の長さ） */
export const POLARIZER_SIZE = 125;

/** カメラから原点までの距離の初期値 */
export const CAMERA_DISTANCE = 300;
/** p5.jsの既定の投影における焦点距離（px）。画角はcanvasの高さから、この値になるように決まる */
export const P5_FOCAL_LENGTH = 800;
/** 偏光板を収める範囲の、canvasの幅に対する割合 */
export const FIT_RATIO = 0.95;
/** 3D表示の列が狭くなる画面の条件。index.htmlの配置の切り替え条件と合わせる */
export const SHORT_LANDSCAPE_QUERY =
  "(orientation: landscape) and (max-height: 500px)";

/** 赤色光の1フレーム当たりの回転角速度（度）。緑・青色光の角速度算出の基準値 */
export const ANGULAR_VELOCITY_R = (2 * 180) / 25;

/** 波長600 nm(赤)のセロハン1枚あたりの光路差 (nm) */
export const OPD_PER_SHEET_R = 212.596704;
/** 波長550 nm(緑)のセロハン1枚あたりの光路差 (nm) */
export const OPD_PER_SHEET_G = 213.5303046;
/** 波長450 nm(青)のセロハン1枚あたりの光路差 (nm) */
export const OPD_PER_SHEET_B = 215.5841246;

/** 赤色光の波長 (nm) */
export const WAVELENGTH_R = 600;
/** 緑色光の波長 (nm) */
export const WAVELENGTH_G = 550;
/** 青色光の波長 (nm) */
export const WAVELENGTH_B = 450;

/**
 * 色ごとの1フレーム当たりの回転角速度（度）を求める。
 * 光速一定のもとでは角速度（振動数相当）は波長に反比例するため、
 * 画面上に描画される波の空間的な波長がWAVELENGTH_R/G/Bの比と一致するよう、
 * 赤色光の角速度(ANGULAR_VELOCITY_R)を基準に波長比から算出する。
 * @param wavelength - 対象の光の波長 (nm)
 * @returns その光の1フレーム当たりの回転角速度（度）
 */
export function computeAngularVelocity(wavelength: number) {
  return (ANGULAR_VELOCITY_R * WAVELENGTH_R) / wavelength;
}

/** 波を表現する際の振幅（sin波によるオフセット距離） */
export const WAVE_AMPLITUDE = 25;
/** 波を球で表現する際の球の半径 */
export const WAVE_POINT_RADIUS = 1.5;

/** 光の強さが強い（表示ON）ときの不透明度 */
export const FULL_OPACITY = 255;
/** 光の強さが弱い（表示OFFに近い）ときの不透明度 */
export const DIM_OPACITY = 50;
/** 波を線で表現する際の、表示OFFに近いときの線の太さ */
export const DIM_STROKE_WEIGHT = 0.1;

/**
 * 赤色光の表示色
 */
export const RED_COLOR = [255, 0, 0] as const;
/**
 * 緑色光の表示色
 */
export const GREEN_COLOR = [0, 255, 0] as const;
/**
 * 青色光の表示色
 */
export const BLUE_COLOR = [0, 0, 255] as const;

// 光の三原色の表示切り替えボタンは、表示中かどうかをJS側で色を入れ替えて示す。
// 光の色そのものを表すため、共通の配色（.btn-*）は使わない。
export const BTN_RED = "bg-red-600 hover:bg-red-500";
export const BTN_GREEN = "bg-green-600 hover:bg-green-500";
export const BTN_BLUE = "bg-blue-600 hover:bg-blue-500";
export const BTN_OFF =
  "bg-bicpema-button-neutral hover:bg-bicpema-button-neutral-hover";

/**
 * ボタンの見た目（色）を切り替える。
 * DOMTokenList.add/removeは空白混じりのトークンを渡すと例外を投げるため、
 * BTN_*定数（スペース区切りの複数クラス文字列）をそのままp5.Elementの
 * addClass/removeClassへ渡すことはできない。個々のクラス名に分割してから
 * classListを操作することで、レイアウト用に付与している他のクラス
 * （flex-1等）を保持したまま安全に入れ替える。
 * @param element - p.select()で取得したp5.Element
 * @param fromClassNames - 取り除くBTN_*定数
 * @param toClassNames - 付け加えるBTN_*定数
 */
export function swapButtonClass(
  element: p5.Element,
  fromClassNames: string,
  toClassNames: string
) {
  element.elt.classList.remove(...fromClassNames.split(" "));
  element.elt.classList.add(...toClassNames.split(" "));
}
