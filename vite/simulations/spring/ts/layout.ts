// layout.ts はcanvas内の配置の計算専用のファイルです。

/** 再生操作ボタンのために、canvasの下に空ける高さ（px） */
export const CONTROLS_SPACE = 72;

/** canvasの高さに対する、おもりの半径の割合（init.tsの画像サイズと合わせる） */
export const BALL_RADIUS_RATIO = 1 / 30;

/** つり合いの位置を区画の中央から下げる量（px）。天井との取り付け線の分 */
const EQUILIBRIUM_OFFSET = 15;

/** 区画の半分のうち、おもりの半径以外に振れ幅の外へ残す余白（px） */
const AMPLITUDE_MARGIN = 20;

/**
 * ばね振り子の配置を計算する。
 * おもりが区画からはみ出す場合は、2本の振幅の比を保ったまま振れ幅を縮小して描く。
 * @param canvasHeight - canvasの高さ
 * @param amplitudes - 上下のばねの振幅
 * @returns 1本分の区画の高さ、区画内のつり合いの位置、振れ幅の描画倍率
 */
export function computeLayout(canvasHeight: number, amplitudes: number[]) {
  const sectionHeight = (canvasHeight - CONTROLS_SPACE) / 2;
  const maxAmplitude = Math.max(
    sectionHeight / 2 - canvasHeight * BALL_RADIUS_RATIO - AMPLITUDE_MARGIN,
    0
  );
  const largest = Math.max(...amplitudes);
  return {
    sectionHeight,
    equilibriumY: sectionHeight / 2 + EQUILIBRIUM_OFFSET,
    amplitudeScale: largest > maxAmplitude ? maxAmplitude / largest : 1
  };
}

/** computeLayoutの計算結果 */
export type SpringLayout = ReturnType<typeof computeLayout>;
