// layout.ts はキャンバスとグラフの配置を、スクロールせず画面内に収まるように計算する専用のファイルです。

import { CANVAS_WIDTH, CANVAS_HEIGHT } from "./constants.js";

/** 左下の再生操作ボタンと右下のグラフ切り替えボタンのために、画面の下に空ける高さ (px) */
const CONTROLS_HEIGHT = 52;
/** 右上の設定ボタンの下端までの高さ (px) */
const SETTINGS_BUTTON_SPACE = 60;
/** 仮想キャンバスの上端から上の車線の車までの、キャンバス幅に対する比 */
const CAR_TOP_RATIO = 0.05;
/** キャンバスとグラフの間隔 (px) */
const GAP = 8;
/** グラフをキャンバスの下に置くために必要な高さ (px)。横長の画面で足りなければ右に置く */
const MIN_GRAPH_HEIGHT = 220;
/** グラフを右に置くときの、画面幅に対するグラフの幅の比 */
const SIDE_GRAPH_WIDTH_RATIO = 0.42;

/** 画面上の矩形 (px)。座標はページの左上が原点 */
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * キャンバスとグラフの位置と大きさを求める。
 * @param windowWidth - ウィンドウの幅
 * @param windowHeight - ウィンドウの高さ
 * @param navHeight - ナビゲーションバーの高さ
 */
export function computeLayout(
  windowWidth: number,
  windowHeight: number,
  navHeight: number
): { canvas: Rect; graph: Rect } {
  const ratio = CANVAS_HEIGHT / CANVAS_WIDTH;
  const height = windowHeight - navHeight;

  // 上の車線の車が右端の設定ボタンに隠れないように、幅が狭いほど上を空ける
  const top = Math.max(0, SETTINGS_BUTTON_SPACE - CAR_TOP_RATIO * windowWidth);
  const canvasHeight = windowWidth * ratio;
  const graphHeight = Math.min(
    height - top - canvasHeight - GAP - CONTROLS_HEIGHT,
    windowWidth
  );

  if (graphHeight >= MIN_GRAPH_HEIGHT || windowWidth <= windowHeight) {
    const graphWidth = Math.min(windowWidth, graphHeight * 2);
    return {
      canvas: {
        x: 0,
        y: navHeight + top,
        width: windowWidth,
        height: canvasHeight
      },
      graph: {
        x: (windowWidth - graphWidth) / 2,
        y: navHeight + top + canvasHeight + GAP,
        width: graphWidth,
        height: graphHeight
      }
    };
  }

  const graphWidth = windowWidth * SIDE_GRAPH_WIDTH_RATIO;
  const canvasWidth = windowWidth - graphWidth - GAP;
  return {
    canvas: {
      x: 0,
      y: navHeight + (height - CONTROLS_HEIGHT - canvasWidth * ratio) / 2,
      width: canvasWidth,
      height: canvasWidth * ratio
    },
    graph: {
      x: canvasWidth + GAP,
      y: navHeight + SETTINGS_BUTTON_SPACE,
      width: graphWidth,
      height: height - SETTINGS_BUTTON_SPACE - CONTROLS_HEIGHT
    }
  };
}
