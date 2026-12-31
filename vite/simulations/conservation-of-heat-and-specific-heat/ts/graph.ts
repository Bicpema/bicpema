// graph.ts は温度の時間変化のグラフ（ChartLine）専用のファイルです。

import type p5 from "p5";
import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";
import { state } from "./state.js";
import { computeTemperatureAtTime } from "./physics.js";

/** グラフの表示領域（1600×800の仮想座標） */
const PANEL = { x: 1090, y: 140, width: 500, height: 480 };

/** グラフをcanvasの下に配置する画面の条件（index.htmlの `max-sm:portrait:` と同じ） */
const STACKED_QUERY = "(width < 40rem) and (orientation: portrait)";

const HOT = "rgb(255, 0, 0)";
const COLD = "rgb(0, 0, 255)";

const currentHot: ChartPoint[] = [];
const currentCold: ChartPoint[] = [];
const curveHot: ChartPoint[] = [];
const curveCold: ChartPoint[] = [];
const equilibrium: ChartPoint[] = [];

/** 接触後だけ温度のラベルを表示するためのフラグ */
let showLabels = false;

/** 現在の点のラベルを返す */
const pointLabel = ({ y }: ChartPoint) =>
  showLabels ? `${y.toFixed(2)} K` : "";

// Chart.jsは番号の小さいデータセットを手前に描くため、現在の点を先頭に置く
const datasets = [
  {
    label: "高温の現在値",
    color: HOT,
    data: currentHot,
    pointRadius: 5,
    showLine: false,
    hideInLegend: true,
    pointLabel
  },
  {
    label: "低温の現在値",
    color: COLD,
    data: currentCold,
    pointRadius: 5,
    showLine: false,
    hideInLegend: true,
    pointLabel
  },
  { label: "物質（高温）", color: HOT, data: curveHot, pointRadius: 0 },
  { label: "物質（低温）", color: COLD, data: curveCold, pointRadius: 0 },
  {
    label: "平衡温度",
    color: "black",
    data: equilibrium,
    pointRadius: 0,
    borderWidth: 1,
    borderDash: [8, 6]
  }
];

const chart = new ChartLine({
  canvasId: "temperatureGraph",
  showLegend: true,
  axes: [
    {
      id: "x",
      direction: "x",
      title: "接触してからの経過時間 (s)",
      max: state.tMax
    },
    {
      id: "y",
      direction: "y",
      title: "温度 (K)",
      min: state.Tmin,
      max: state.Tmax
    }
  ],
  datasets
});

/**
 * 温度の状態をグラフへ反映する。接触前は初期温度の点だけを薄く表示する。
 * @param contact - 接触しているか
 * @param cooling - 温度変化の係数
 */
export function updateTemperatureGraph(contact: boolean, cooling: number) {
  showLabels = contact;
  datasets[0].color = contact ? HOT : "rgba(255, 0, 0, 0.5)";
  datasets[1].color = contact ? COLD : "rgba(0, 0, 255, 0.5)";

  const time = contact ? Math.min(state.t, state.tMax) : 0;
  currentHot[0] = { x: time, y: contact ? state.Thot : state.Thot0 };
  currentCold[0] = { x: time, y: contact ? state.Tcold : state.Tcold0 };

  /** 初期温度から平衡温度へ向かう温度変化の点列を作る */
  const curve = (T0: number) =>
    Array.from({ length: state.tMax + 1 }, (_, x) => ({
      x,
      y: computeTemperatureAtTime(state.Teq, T0, cooling, x)
    }));
  curveHot.splice(0, Infinity, ...(contact ? curve(state.Thot0) : []));
  curveCold.splice(0, Infinity, ...(contact ? curve(state.Tcold0) : []));
  equilibrium.splice(
    0,
    Infinity,
    ...(contact
      ? [
          { x: 0, y: state.Teq },
          { x: state.tMax, y: state.Teq }
        ]
      : [])
  );
  chart.update();
}

/**
 * グラフの表示領域をcanvasに合わせる。
 * スマートフォンの縦向きでは重ねると文字が読めない大きさになるため、CSSの配置に任せる。
 * @param p - p5インスタンス
 */
export function layoutTemperatureGraph(p: p5) {
  const panel = document.getElementById("temperatureGraphPanel");
  if (!panel) return;
  if (window.matchMedia(STACKED_QUERY).matches) {
    for (const property of ["left", "top", "width", "height"]) {
      panel.style.removeProperty(property);
    }
    return;
  }
  // index.tsの描画と同じく、1600×800の領域をcanvasの中央に収める
  const scale = Math.min(p.width / 1600, p.height / 800);
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    panel,
    PANEL,
    scale,
    { x: (p.width - 1600 * scale) / 2, y: (p.height - 800 * scale) / 2 }
  );
}
