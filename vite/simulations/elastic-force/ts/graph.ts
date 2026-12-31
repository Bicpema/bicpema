// graph.ts はフックの法則のグラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";
import {
  state,
  V_W,
  GRAPH_PANEL,
  GRAPH_X_RANGE,
  GRAPH_Y_RANGE
} from "./state.js";
import { CURRENT_POINT_COLOR, HOOKE_LINE_COLOR } from "./constants.js";

/** 現在の伸びと弾性力の点 */
const currentPoint: ChartPoint[] = [{ x: 0, y: 0 }];
/** F = kx の直線の両端 */
const hookeLine: ChartPoint[] = [
  { x: 0, y: 0 },
  { x: 0, y: 0 }
];

const chart = new ChartLine({
  canvasId: "hookeGraph",
  title: "フックの法則  F = kx",
  axes: [
    {
      id: "x",
      direction: "x",
      title: "ばねの伸び x (cm)",
      min: -GRAPH_X_RANGE,
      max: GRAPH_X_RANGE,
      tickStep: 10
    },
    {
      id: "y",
      direction: "y",
      title: "弾性力 F (N)",
      min: -GRAPH_Y_RANGE,
      max: GRAPH_Y_RANGE,
      tickStep: 10
    }
  ],
  // Chart.jsは番号の小さいデータセットを手前に描くため、現在の点を先頭に置く
  datasets: [
    {
      label: "現在の状態",
      color: CURRENT_POINT_COLOR,
      data: currentPoint,
      pointRadius: 7,
      /** 現在の伸びと弾性力を点の横に表示する */
      pointLabel: ({ x, y }) => `(${x.toFixed(1)}, ${y.toFixed(2)})`
    },
    {
      label: "F = kx",
      color: HOOKE_LINE_COLOR,
      data: hookeLine,
      pointRadius: 0
    }
  ]
});

/**
 * ばねの状態をグラフへ反映する。
 */
export function updateHookeGraph() {
  const spring = state.springs[0];
  if (!spring) return;

  const { k, displacement } = spring;
  // 直線は縦軸の範囲に収まる長さで描く
  const maxX = Math.min(GRAPH_X_RANGE, (GRAPH_Y_RANGE / k) * 100);
  [-maxX, maxX].forEach((x, i) => {
    hookeLine[i] = { x, y: k * (x / 100) };
  });
  currentPoint[0] = { x: displacement * 100, y: k * displacement };
  chart.setTitle(`フックの法則  F = kx（k = ${k} N/m）`);
  chart.update();
}

/**
 * グラフの表示領域を、p5のcanvasの右半分に合わせる。
 * @param p - p5インスタンス
 */
export function layoutHookeGraph(p: p5) {
  const panel = document.getElementById("hookeGraphPanel");
  if (!panel) return;
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    panel,
    GRAPH_PANEL,
    p.width / V_W
  );
}
