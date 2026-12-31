// graph.ts は車のx-tグラフ・v-tグラフ（ChartLine）専用のファイルです。

import {
  ChartLine,
  type ChartLineAxis,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { state } from "./state.js";
import {
  DEFAULT_SIMULATION_DURATION,
  YELLOW_CAR_COLOR,
  RED_CAR_COLOR
} from "./constants.js";

const valueAxis: ChartLineAxis = {
  id: "y",
  direction: "y",
  title: "",
  max: 1
};

/** 車1台分のデータセット。`data` は表示中のグラフに合わせて差し替える */
const createDataset = (label: string, color: string) => ({
  label,
  color,
  data: [] as ChartPoint[],
  pointRadius: 0,
  fillColor: "rgba(0, 0, 0, 0.1)"
});
const yellow = createDataset("黄色い車のデータ", YELLOW_CAR_COLOR);
const red = createDataset("赤い車のデータ", RED_CAR_COLOR);

const chart = new ChartLine({
  canvasId: "graphCanvas",
  showLegend: true,
  axes: [
    {
      id: "x",
      direction: "x",
      title: "経過時間 t (s)",
      max: DEFAULT_SIMULATION_DURATION
    },
    valueAxis
  ],
  datasets: [yellow, red]
});

/**
 * 車の状態と表示の切り替えをグラフへ反映する。
 */
export function updateGraph() {
  const { YELLOW_CAR, RED_CAR, graphData } = state;
  if (!YELLOW_CAR || !RED_CAR) return;

  const speed = Math.max(YELLOW_CAR.speed, RED_CAR.speed);
  yellow.data = graphData ? YELLOW_CAR.xarr : YELLOW_CAR.varr;
  red.data = graphData ? RED_CAR.xarr : RED_CAR.varr;
  valueAxis.title = graphData ? "移動距離 x (cm)" : "速度 v [cm/s]";
  chart.setTitle(graphData ? "x-tグラフ" : "v-tグラフ");
  chart.setAxisMax(
    "y",
    graphData ? speed * DEFAULT_SIMULATION_DURATION : speed
  );
  chart.update();
}
