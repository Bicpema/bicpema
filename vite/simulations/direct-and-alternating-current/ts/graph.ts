// graph.ts は電圧・電流の時間グラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartLineDataset,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import {
  placeOnCanvas,
  type OverlayRect
} from "@bicpema/lib/canvas/canvas-overlay.js";
import {
  CURRENT_COLOR,
  EFFECTIVE_COLOR,
  GRAPH_DURATION,
  GRAPH_HEIGHT,
  GRAPH_SAMPLE_INTERVAL,
  GRAPH_TOP,
  MAX_CURRENT,
  MAX_VOLTAGE,
  PANEL_W,
  V_W,
  VOLTAGE_COLOR
} from "./constants.js";
import { calculateEffectiveValue } from "./physics.js";
import { state } from "./state.js";

/** 波形の山が枠に重ならないように、縦軸に持たせる余裕 */
const AXIS_MARGIN = 1.15;
/** グラフをcanvasの下に並べる画面の、canvasの最大の幅（px） */
const STACKED_MAX_WIDTH = 600;
/** グラフをcanvasの下に並べるときの、グラフ1つの最小の高さ（px） */
const STACKED_MIN_HEIGHT = 120;
/** グラフをcanvasの下に並べるときの、上端の位置（仮想座標）と下の余白（px） */
const STACKED_TOP = 350;
const STACKED_BOTTOM_MARGIN = 60;

/** 横軸の左端の時刻 (s) */
let pageStart = 0;
/** 最後に点を加えた時刻 (s) */
let lastSampleTime = 0;

const dcVoltagePoints: ChartPoint[] = [];
const dcCurrentPoints: ChartPoint[] = [];
const acVoltagePoints: ChartPoint[] = [];
const acCurrentPoints: ChartPoint[] = [];
/** 交流の電圧の実効値を示す水平な線の両端 */
const effectiveLine: ChartPoint[] = [
  { x: 0, y: 0 },
  { x: GRAPH_DURATION, y: 0 }
];

/**
 * 電圧と電流のグラフを作る。
 * @param canvasId - canvas要素のID
 * @param name - 凡例に付ける回路の名前
 * @param voltage - 電圧の点
 * @param current - 電流の点
 * @param extra - 追加のデータセット
 * @returns グラフ
 */
function createGraph(
  canvasId: string,
  name: string,
  voltage: ChartPoint[],
  current: ChartPoint[],
  extra: ChartLineDataset[] = []
) {
  return new ChartLine({
    canvasId,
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
        title: "電圧 (V)",
        color: VOLTAGE_COLOR,
        min: -MAX_VOLTAGE * AXIS_MARGIN,
        max: MAX_VOLTAGE * AXIS_MARGIN,
        tickValues: [-MAX_VOLTAGE, 0, MAX_VOLTAGE]
      },
      {
        id: "y1",
        direction: "y",
        title: "電流 (A)",
        color: CURRENT_COLOR,
        position: "right",
        min: -MAX_CURRENT * AXIS_MARGIN,
        max: MAX_CURRENT * AXIS_MARGIN,
        tickValues: [-MAX_CURRENT, 0, MAX_CURRENT],
        hideGrid: true
      }
    ],
    datasets: [
      {
        label: `${name}の電圧`,
        color: VOLTAGE_COLOR,
        data: voltage,
        pointRadius: 0
      },
      {
        label: `${name}の電流`,
        color: CURRENT_COLOR,
        data: current,
        yAxisID: "y1",
        pointRadius: 0,
        borderDash: [6, 3]
      },
      ...extra
    ]
  });
}

const dcGraph = createGraph(
  "dcGraph",
  "直流",
  dcVoltagePoints,
  dcCurrentPoints
);
const acGraph = createGraph(
  "acGraph",
  "交流",
  acVoltagePoints,
  acCurrentPoints,
  [
    {
      label: "実効値",
      color: EFFECTIVE_COLOR,
      data: effectiveLine,
      pointRadius: 0,
      borderWidth: 2,
      borderDash: [2, 3]
    }
  ]
);

/** 現在の電圧と電流を、グラフの点に加える。 */
function addSample() {
  const x = state.time - pageStart;
  dcVoltagePoints.push({ x, y: state.dc.voltage });
  dcCurrentPoints.push({ x, y: state.dc.current });
  acVoltagePoints.push({ x, y: state.ac.voltage });
  acCurrentPoints.push({ x, y: state.ac.current });
  lastSampleTime = state.time;
}

/** グラフの点をすべて消す。 */
function clearSamples() {
  for (const points of [
    dcVoltagePoints,
    dcCurrentPoints,
    acVoltagePoints,
    acCurrentPoints
  ]) {
    points.length = 0;
  }
}

/** 現在の設定をグラフに反映し、描き直す。 */
export function refreshGraphs() {
  // 開始前に設定を変えたときは、始点も新しい設定の値にする
  if (state.time === 0) {
    clearSamples();
    addSample();
  }
  const effectiveVoltage = calculateEffectiveValue(state.acMaxVoltage);
  for (const point of effectiveLine) point.y = effectiveVoltage;
  dcGraph.update();
  acGraph.update();
}

/** グラフを最初の状態に戻す。 */
export function resetGraphs() {
  pageStart = 0;
  refreshGraphs();
}

/** 一定の時間ごとに、現在の電圧と電流をグラフに加える。右端まで描いたら次のページに進む。 */
export function recordGraphs() {
  if (state.time - lastSampleTime < GRAPH_SAMPLE_INTERVAL) return;
  if (state.time - pageStart > GRAPH_DURATION) {
    pageStart += GRAPH_DURATION;
    clearSamples();
  }
  addSample();
  refreshGraphs();
}

/**
 * グラフの表示領域を求める。縦長の画面では、canvasの下の空いた場所に縦に並べる。
 * @param width - canvasの幅（px）
 * @param availableHeight - canvasの上端から画面の下端までの高さ（px）
 * @returns 直流・交流の順の表示領域（仮想座標）と、縦に並べるかどうか
 */
export function calculateGraphLayout(
  width: number,
  availableHeight: number
): { rects: [OverlayRect, OverlayRect]; isStacked: boolean } {
  const scale = width / V_W;
  const stackedHeight =
    ((availableHeight - STACKED_BOTTOM_MARGIN) / scale - STACKED_TOP) / 2;
  if (
    width <= STACKED_MAX_WIDTH &&
    stackedHeight * scale >= STACKED_MIN_HEIGHT
  ) {
    const rect = { x: 0, width: V_W, height: stackedHeight };
    return {
      rects: [
        { ...rect, y: STACKED_TOP },
        { ...rect, y: STACKED_TOP + stackedHeight }
      ],
      isStacked: true
    };
  }
  const rect = { y: GRAPH_TOP, width: PANEL_W - 20, height: GRAPH_HEIGHT };
  return {
    rects: [
      { ...rect, x: 10 },
      { ...rect, x: PANEL_W + 10 }
    ],
    isStacked: false
  };
}

/**
 * グラフの表示領域を、p5のcanvasに合わせる。
 * @param p - p5インスタンス
 */
export function layoutGraphs(p: p5) {
  const container = document.getElementById("p5Container");
  const { canvas } = p.drawingContext as CanvasRenderingContext2D;
  const { rects, isStacked } = calculateGraphLayout(
    p.width,
    (container?.offsetHeight ?? 0) - canvas.offsetTop
  );
  state.isGraphStacked = isStacked;
  ["dcGraphPanel", "acGraphPanel"].forEach((id, i) => {
    const panel = document.getElementById(id);
    if (panel) placeOnCanvas(canvas, panel, rects[i], p.width / V_W);
  });
}
