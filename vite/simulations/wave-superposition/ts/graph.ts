// graph.ts は観測点の変位の数値と時間グラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import {
  placeOnCanvas,
  type OverlayRect
} from "@bicpema/lib/canvas/canvas-overlay.js";
import {
  GRAPH_DURATION,
  GRAPH_SAMPLE_INTERVAL,
  MAX_DISPLACEMENT,
  SUM_COLOR,
  V_H,
  V_W,
  WATER_W,
  WAVE1_COLOR,
  WAVE2_COLOR
} from "./constants.js";
import {
  calculateDisplacements,
  calculatePathDifferenceRatio,
  formatDisplacements,
  type WaveView
} from "./physics.js";
import { state } from "./state.js";

/** 数値とグラフをcanvasの下に並べる画面の、canvasの最大の幅（px） */
const STACKED_MAX_WIDTH = 600;
/** canvasの下に並べるときの、最小の高さと下の余白（px） */
const STACKED_MIN_HEIGHT = 220;
const STACKED_BOTTOM_MARGIN = 60;

/** 横軸の左端の時刻 (s) */
let pageStart = 0;
const points: Record<WaveView, ChartPoint[]> = {
  wave1: [],
  wave2: [],
  sum: []
};

const graph = new ChartLine({
  canvasId: "displacementGraph",
  showLegend: true,
  axes: [
    {
      id: "x",
      direction: "x",
      title: "時間 t (s)",
      max: GRAPH_DURATION,
      tickStep: 2,
      /** ページの先頭の時刻を加えて、経過時間を表示する */
      tickFormat: (value) => String(pageStart + value)
    },
    {
      id: "y",
      direction: "y",
      title: "変位 y (cm)",
      min: -MAX_DISPLACEMENT,
      max: MAX_DISPLACEMENT,
      tickStep: 2
    }
  ],
  // Chart.jsは番号の小さいデータセットを手前に描くため、波1と波2を先に置く
  datasets: [
    {
      label: "波1",
      color: WAVE1_COLOR,
      data: points.wave1,
      pointRadius: 0,
      borderWidth: 1.5,
      borderDash: [6, 3]
    },
    {
      label: "波2",
      color: WAVE2_COLOR,
      data: points.wave2,
      pointRadius: 0,
      borderWidth: 1.5,
      borderDash: [2, 2]
    },
    {
      label: "合成波",
      color: SUM_COLOR,
      data: points.sum,
      pointRadius: 0,
      borderWidth: 2.5
    }
  ]
});

/**
 * 観測点の変位をグラフの点に加える。
 * @param time - 時刻 (s)
 */
function addPoint(time: number) {
  const displacements = calculateDisplacements(
    state.observer,
    time,
    state.settings
  );
  const x = time - pageStart;
  points.wave1.push({ x, y: displacements.wave1 });
  points.wave2.push({ x, y: displacements.wave2 });
  points.sum.push({ x, y: displacements.sum });
}

/**
 * 観測点の数値とグラフを、現在の状態に合わせる。
 * 観測点や設定を変えたときに過去の変位も変わるため、グラフの点は毎回計算し直す。
 */
export function refreshGraph() {
  const { observer, settings, time } = state;
  pageStart = Math.floor(time / GRAPH_DURATION) * GRAPH_DURATION;
  for (const series of Object.values(points)) series.length = 0;
  const count = Math.floor((time - pageStart) / GRAPH_SAMPLE_INTERVAL);
  // 最後の点が近すぎると線の先端が乱れるため、直前の点を除いて現在の時刻の点を加える
  for (let i = 0; i < count; i++) {
    addPoint(pageStart + i * GRAPH_SAMPLE_INTERVAL);
  }
  addPoint(time);
  graph.update();

  const texts = formatDisplacements(
    calculateDisplacements(observer, time, settings)
  );
  /**
   * 要素の文字列を変える。
   * @param id - 要素のid
   * @param text - 文字列
   */
  const show = (id: string, text: string) => {
    const element = document.getElementById(id);
    if (element) element.textContent = text;
  };
  show("wave1Value", texts.wave1);
  show("wave2Value", texts.wave2);
  show("sumValue", texts.sum);
  show(
    "pathDifferenceValue",
    calculatePathDifferenceRatio(observer, settings).toFixed(2)
  );
}

/**
 * 数値とグラフの表示領域を求める。縦長の画面では、canvasの下の空いた場所に置く。
 * @param width - canvasの幅（px）
 * @param availableHeight - canvasの上端から画面の下端までの高さ（px）
 * @returns 水面の幅と、数値とグラフの表示領域（仮想座標）
 */
export function calculateLayout(
  width: number,
  availableHeight: number
): { waterWidth: number; panel: OverlayRect } {
  const scale = width / V_W;
  const stackedHeight = availableHeight - STACKED_BOTTOM_MARGIN - V_H * scale;
  if (width <= STACKED_MAX_WIDTH && stackedHeight >= STACKED_MIN_HEIGHT) {
    return {
      waterWidth: V_W,
      panel: { x: 0, y: V_H, width: V_W, height: stackedHeight / scale }
    };
  }
  return {
    waterWidth: WATER_W,
    panel: { x: WATER_W, y: 0, width: V_W - WATER_W, height: V_H }
  };
}

/**
 * 水面の幅と、数値とグラフの表示領域を、画面の大きさに合わせる。
 * @param p - p5インスタンス
 */
export function layoutPanel(p: p5) {
  const container = document.getElementById("p5Container");
  const panel = document.getElementById("observerPanel");
  if (!container || !panel) return;
  const { canvas } = p.drawingContext as CanvasRenderingContext2D;
  const layout = calculateLayout(
    p.width,
    container.offsetHeight - canvas.offsetTop
  );
  state.waterWidth = layout.waterWidth;
  placeOnCanvas(canvas, panel, layout.panel, p.width / V_W);
}
