// graph.ts はI-Vグラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";
import { CURRENT_COLOR, GRAPH_MAX, VOLTAGE } from "./constants.js";
import { state } from "./state.js";

/** 現在の電圧と電流の点 */
const currentPoint: ChartPoint[] = [{ x: 0, y: 0 }];
/** I = V / R の直線の両端 */
const ohmLine: ChartPoint[] = [
  { x: 0, y: 0 },
  { x: VOLTAGE.max, y: 0 }
];

const chart = new ChartLine({
  canvasId: "ivGraph",
  title: "I-Vグラフ（回路全体）",
  axes: [
    {
      id: "x",
      direction: "x",
      title: "電圧 V (V)",
      max: GRAPH_MAX.voltage,
      tickStep: 2
    },
    // 回路の種類や抵抗値による傾きの違いを比べられるよう、範囲を固定する
    {
      id: "y",
      direction: "y",
      title: "電流 I (A)",
      max: GRAPH_MAX.current,
      tickStep: 0.4
    }
  ],
  // Chart.jsは番号の小さいデータセットを手前に描くため、現在の点を先頭に置く
  datasets: [
    {
      label: "現在の状態",
      color: `rgb(${CURRENT_COLOR.join(", ")})`,
      data: currentPoint,
      pointRadius: 6,
      /** 現在の電圧と電流を点の横に表示する */
      pointLabel: ({ x, y }) => `${x} V, ${y.toFixed(2)} A`
    },
    { label: "I = V / R", data: ohmLine, pointRadius: 0 }
  ]
});

/** 回路の状態をグラフへ反映する。 */
export function updateIvGraph(): void {
  const { totalCurrent, totalResistance } = state.circuit;
  currentPoint[0] = { x: state.voltage, y: totalCurrent };
  ohmLine[1] = { x: VOLTAGE.max, y: VOLTAGE.max / totalResistance };
  chart.update();
}

/**
 * グラフの表示領域を、画面の配置に合わせる。
 * @param p - p5インスタンス
 */
export function layoutIvGraph(p: p5): void {
  const panel = document.getElementById("ivGraphPanel");
  if (!panel) return;
  const { graph, scale, offsetX, offsetY } = state.layout;
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    panel,
    graph,
    scale,
    { x: offsetX, y: offsetY }
  );
}
