// graph.ts は温度と熱量のグラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";

/** グラフの表示領域（仮想座標） */
const PANEL = { x: 590, y: 60, width: 580, height: 480 };
/** 縦軸の範囲。温度変化をそのまま縦の長さとして扱う */
const Y_MAX = 436;
/** 加熱前の温度を表す高さ */
const Y_START = Y_MAX / 7;

const lineA: ChartPoint[] = [];
const lineB: ChartPoint[] = [];

const chart = new ChartLine({
  canvasId: "heatGraph",
  showLegend: true,
  // 数値を示さない模式的なグラフのため、目盛りの値は表示しない
  axes: [
    {
      id: "x",
      direction: "x",
      title: "加熱時間（加えた熱量 Q）",
      max: 1,
      hideTicks: true
    },
    {
      id: "y",
      direction: "y",
      title: "温度 (K)",
      max: Y_MAX,
      hideTicks: true
    }
  ],
  datasets: [
    { label: "物質A", color: "rgb(255, 0, 0)", data: lineA, pointRadius: 0 },
    {
      label: "物質B",
      color: "rgba(0, 0, 255, 0.6)",
      data: lineB,
      pointRadius: 0
    }
  ]
});

/**
 * 各物質の温度変化をグラフへ反映する。
 * @param deltaA - 物質Aの温度変化
 * @param deltaB - 物質Bの温度変化
 */
export function updateHeatGraph(deltaA: number, deltaB: number) {
  [
    [lineA, deltaA],
    [lineB, deltaB]
  ].forEach(([line, delta]) => {
    (line as ChartPoint[]).splice(
      0,
      Infinity,
      { x: 0, y: Y_START },
      { x: 1, y: Y_START + (delta as number) }
    );
  });
  chart.update();
}

/**
 * グラフの表示領域をcanvasに合わせる。
 * @param p - p5インスタンス
 */
export function layoutHeatGraph(p: p5) {
  const panel = document.getElementById("heatGraphPanel");
  if (!panel) return;
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    panel,
    PANEL,
    p.width / 1200
  );
}
