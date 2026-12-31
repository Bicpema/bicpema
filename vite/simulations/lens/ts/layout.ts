// layout.tsはキャンバスの大きさに応じた寸法の計算専用のファイルです。

/** この幅（px）未満のキャンバスは、モバイル向けの寸法で描画する */
const COMPACT_MAX_WIDTH = 768;
/** モバイル向けの文字サイズ（px） */
const COMPACT_TEXT_SIZE = 11;

/**
 * キャンバスの大きさから、文字・物体・方眼・レンズ・拡大表示の寸法を計算する。
 * モバイル向けの寸法では、物体の画像が左端の目盛りに重ならない大きさにし、
 * 拡大表示を方眼の上に置く。物体の高さが方眼の2目盛りになる比率は画面幅によらず保つ。
 * @param width - キャンバスの幅
 * @param height - キャンバスの高さ
 * @returns 各寸法
 */
export function computeLayout(width: number, height: number) {
  if (width >= COMPACT_MAX_WIDTH) {
    const lensWidth = width / 48;
    const lensHeight = 7 * lensWidth;
    return {
      isCompact: false,
      textSize: width / 75,
      objectHeight: height / 8,
      gridHeight: height / 4,
      lensWidth,
      lensHeight,
      /** 拡大表示の像を描き始めるy座標 */
      previewY: height / 2 - lensHeight - 10
    };
  }
  const objectHeight = Math.min(height / 8, width * 0.11);
  const gridHeight = 2 * objectHeight;
  const lensHeight = 2.25 * objectHeight;
  return {
    isCompact: true,
    textSize: COMPACT_TEXT_SIZE,
    objectHeight,
    gridHeight,
    lensWidth: lensHeight / 7,
    lensHeight,
    previewY: height / 2 - gridHeight - 12 - lensHeight / 2
  };
}

/**
 * 中央揃えの文字列がキャンバスからはみ出さないように、x座標を調整する。
 * @param x - 文字列の中心のx座標
 * @param textWidth - 文字列の幅
 * @param width - キャンバスの幅
 * @returns 調整後のx座標
 */
export function clampTextX(x: number, textWidth: number, width: number) {
  const half = textWidth / 2 + 2;
  return Math.min(Math.max(x, half), width - half);
}
