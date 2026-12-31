// graph.ts は崩壊曲線のグラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartLineAxis,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";
import { state } from "./state.js";
import { computeRemainingCount } from "./physics.js";
import { HALF_LIFE_IODINE_131, HALF_LIFE_CARBON_14 } from "./constants.js";

/** 右上の原子グリッドと重ならない、canvas下部の表示領域（仮想座標） */
const PANEL = { x: 20, y: 335, width: 960, height: 175 };
/** 崩壊曲線を分割する数 */
const CURVE_STEPS = 200;
/** ガイド線を引く半減期の回数 */
const GUIDE_COUNT = 4;

const marker: ChartPoint[] = [];
const curve: ChartPoint[] = [];
const guides: ChartPoint[][] = Array.from({ length: GUIDE_COUNT }, () => []);

const timeAxis: ChartLineAxis = {
  id: "x",
  direction: "x",
  title: "",
  max: 1,
  tickValues: []
};
const amountAxis: ChartLineAxis = {
  id: "y",
  direction: "y",
  title: "",
  max: 1,
  tickValues: [],
  /** 原子の総数に対する割合（1、1/2、…）で表示する */
  tickFormat: (value) => {
    const ratio = Math.round(state.N0 / value);
    return ratio === 1 ? "1" : `1/${ratio}`;
  }
};

const chart = new ChartLine({
  canvasId: "decayGraph",
  axes: [timeAxis, amountAxis],
  // Chart.jsは番号の小さいデータセットを手前に描くため、現在の点を先頭に置く
  datasets: [
    { label: "現在", color: "#f32121", data: marker, pointRadius: 5 },
    { label: "崩壊曲線", color: "black", data: curve, pointRadius: 0 },
    ...guides.map((data) => ({
      label: "半減期",
      color: "rgb(72, 192, 225)",
      data,
      pointRadius: 0,
      borderWidth: 1
    }))
  ]
});

/**
 * 現在の経過時間と物質をグラフへ反映する。
 */
export function updateDecayGraph() {
  const { halfLife, maxYears, N0, currentTime } = state;
  /** 経過時間に対する残りの原子数の点を返す */
  const at = (x: number) => ({
    x,
    y: computeRemainingCount(N0, halfLife, x)
  });

  curve.length = 0;
  for (let i = 0; i <= CURVE_STEPS; i++) {
    curve.push(at((maxYears * i) / CURVE_STEPS));
  }
  marker[0] = at(currentTime);

  const steps = Array.from({ length: GUIDE_COUNT + 1 }, (_, i) =>
    at(halfLife * i)
  );
  guides.forEach((guide, i) => {
    const { x, y } = steps[i + 1];
    guide.splice(0, guide.length, { x, y: 0 }, { x, y }, { x: 0, y });
  });
  timeAxis.tickValues!.splice(0, Infinity, ...steps.map((s) => s.x));
  amountAxis.tickValues!.splice(0, Infinity, ...steps.map((s) => s.y));

  const isIodine = halfLife === HALF_LIFE_IODINE_131;
  timeAxis.title = isIodine ? "経過日数 (日)" : "経過年数 (年)";
  if (isIodine) amountAxis.title = "ヨウ素の量";
  else if (halfLife === HALF_LIFE_CARBON_14) amountAxis.title = "炭素の量";
  else amountAxis.title = "セシウムの量";

  chart.setAxisMax("x", maxYears);
  chart.setAxisMax("y", N0);
  chart.update();
}

/**
 * グラフの表示領域をcanvasに合わせる。
 * @param p - p5インスタンス
 */
export function layoutDecayGraph(p: p5) {
  const panel = document.getElementById("decayGraphPanel");
  if (!panel) return;
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    panel,
    PANEL,
    p.width / 1000
  );
}
