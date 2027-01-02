// layout.ts は、画面の縦横に合わせた配置を決めるファイルです。p5とDOMには依存しません。

/** 仮想座標の矩形 */
interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** 画面の配置。座標はすべて仮想座標 */
interface Arrangement {
  width: number;
  height: number;
  /** 水流モデルの左上 */
  water: { x: number; y: number };
  /** 回路図の左上と拡大率 */
  circuit: { x: number; y: number; scale: number };
  /** I-Vグラフの領域 */
  graph: Rect;
}

/** 横長の画面の配置。右上は設定ボタン、左下は再生操作ボタンのために空ける */
const LANDSCAPE: Arrangement = {
  width: 1000,
  height: 562.5,
  water: { x: 10, y: 10 },
  circuit: { x: 640, y: 90, scale: 1 },
  graph: { x: 630, y: 310, width: 355, height: 240 }
};

/** 縦長の画面の配置。上端は設定ボタン、下端は再生操作ボタンのために空ける */
const PORTRAIT: Arrangement = {
  width: 600,
  height: 1100,
  water: { x: 0, y: 60 },
  circuit: { x: 110, y: 540, scale: 1.1 },
  graph: { x: 20, y: 770, width: 560, height: 235 }
};

/** 画面の配置と、仮想座標からcanvasへの変換 */
export interface Layout extends Arrangement {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/**
 * canvasの大きさに合わせて、全体が収まる配置を求める。
 * @param canvasWidth - canvasの幅
 * @param canvasHeight - canvasの高さ
 * @returns 配置
 */
export function computeLayout(
  canvasWidth: number,
  canvasHeight: number
): Layout {
  const arrangement = canvasWidth < canvasHeight ? PORTRAIT : LANDSCAPE;
  const scale = Math.min(
    canvasWidth / arrangement.width,
    canvasHeight / arrangement.height
  );
  return {
    ...arrangement,
    scale,
    offsetX: (canvasWidth - arrangement.width * scale) / 2,
    offsetY: (canvasHeight - arrangement.height * scale) / 2
  };
}
