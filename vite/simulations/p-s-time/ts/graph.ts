// graph.ts はグラフ描画専用のファイルです。

import {
  ChartLine,
  type ChartLineAxis,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { SECTION_SIZE, STATION_NAMES } from "./constants.js";
import { calculatePsTime } from "./physics.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/** 縦軸の最大値を切り上げる単位 (秒) */
const PS_TIME_AXIS_STEP = 5;
/** 直線の色 */
const LINE_COLOR = "rgb(130, 80, 0)";
/** 観測点の色 */
const STATION_COLOR = "rgb(30, 30, 30)";

/** 震源距離とP-S時間の関係を表すグラフ */
export class PsTimeGraph {
  private readonly stationData: ChartPoint[] = [];
  private readonly lineData: ChartPoint[] = [];

  private readonly psTimeAxis: ChartLineAxis = {
    id: "y",
    direction: "y",
    title: "P-S時間 (秒)",
    max: PS_TIME_AXIS_STEP
  };

  private readonly chartLine = new ChartLine({
    canvasId: "graphCanvas",
    title: "震源距離とP-S時間の関係",
    axes: [
      {
        id: "x",
        direction: "x",
        title: "震源距離 (km)",
        max: SECTION_SIZE.width
      },
      this.psTimeAxis
    ],
    // 番号の小さいデータセットが手前に描かれるため、観測点を先頭に置く
    datasets: [
      {
        label: "観測点",
        color: STATION_COLOR,
        data: this.stationData,
        pointRadius: 5,
        showLine: false,
        /**
         * 観測点の名前を点の横に表示する。
         * @param point - 観測点のデータ
         */
        pointLabel: (point) =>
          STATION_NAMES[this.stationData.indexOf(point)] ?? ""
      },
      {
        label: "P-S時間",
        color: LINE_COLOR,
        data: this.lineData,
        pointRadius: 0
      }
    ]
  });

  /** 現在の設定値をグラフに反映する。非表示の間は何もしない。 */
  update() {
    if (!state.graphVisible) return;
    const maxDistance = SECTION_SIZE.width;
    const maxPsTime = calculatePsTime(maxDistance, state);
    this.stationData.length = 0;
    for (const distance of getDistances()) {
      this.stationData.push({
        x: distance,
        y: calculatePsTime(distance, state)
      });
    }
    this.lineData.length = 0;
    this.lineData.push({ x: 0, y: 0 }, { x: maxDistance, y: maxPsTime });

    const axisMax =
      Math.ceil(maxPsTime / PS_TIME_AXIS_STEP) * PS_TIME_AXIS_STEP;
    this.psTimeAxis.max = axisMax;
    this.chartLine.setAxisMax("y", axisMax);
    this.chartLine.update();
  }
}
