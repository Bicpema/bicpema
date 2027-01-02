// view.ts は、3Dの水流モデルを見る向きを扱うファイルです。p5とDOMには依存しません。

/** 3Dの点。yは下向きが正、zは手前が正 */
export interface Point3 {
  x: number;
  y: number;
  z: number;
}

/** 見る向き（rad） */
export interface View {
  /** 見下ろす角度 */
  pitch: number;
  /** 左右に回した角度 */
  yaw: number;
}

/** 初期の向き。水面の高さを横に比べやすいよう、ほぼ正面から見下ろす */
export const INITIAL_VIEW: View = { pitch: 0.55, yaw: 0.1 };
/** 見下ろす角度の範囲。高低差が読み取れるよう、真上や真下からは見せない */
const PITCH_RANGE = { min: 0.1, max: 1.1 };
/** 左右に回せる角度の範囲 */
const YAW_RANGE = { min: -0.9, max: 0.9 };
/** ドラッグした距離1あたりの回転角 */
const ROTATION_PER_DISTANCE = 0.006;

/**
 * ドラッグした距離に応じて、見る向きを変える。
 * @param view - 現在の向き
 * @param dx - 横方向の距離
 * @param dy - 縦方向の距離
 * @returns 新しい向き
 */
export function rotateView({ pitch, yaw }: View, dx: number, dy: number): View {
  return {
    pitch: Math.min(
      PITCH_RANGE.max,
      Math.max(PITCH_RANGE.min, pitch + dy * ROTATION_PER_DISTANCE)
    ),
    yaw: Math.min(
      YAW_RANGE.max,
      Math.max(YAW_RANGE.min, yaw + dx * ROTATION_PER_DISTANCE)
    )
  };
}

/**
 * 3Dの点が画面のどこに見えるかを求める（平行投影）。
 * WEBGLの rotateX(-pitch)・rotateY(yaw) の順の変換と一致する。
 * @param point - 回転の中心を原点とした点
 * @param view - 見る向き
 * @returns 回転の中心を原点とした画面上の位置
 */
export function projectPoint(
  { x, y, z }: Point3,
  { pitch, yaw }: View
): { x: number; y: number } {
  const depth = -x * Math.sin(yaw) + z * Math.cos(yaw);
  return {
    x: x * Math.cos(yaw) + z * Math.sin(yaw),
    y: y * Math.cos(pitch) + depth * Math.sin(pitch)
  };
}
