// graph.ts は波のエネルギーの内訳のグラフ（ChartLine）専用のファイルです。

import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { LOST_COLOR, MAX_AMPLITUDE, REFLECTED_COLOR } from "./constants.js";
import { calculateReflectionRatio, calculateWaveEnergy } from "./physics.js";
import { getCondition } from "./state.js";

/** 棒の幅の半分（横軸の目盛り1つを1とする） */
const HALF_BAR = 0.3;
/** 横軸で、ブロックなし・ありの棒を置く位置 */
const BAR_POSITIONS = [1, 2];

const reflectedPoints: ChartPoint[] = [];
const totalPoints: ChartPoint[] = [];

// 手前に反射した分、奥に全体を塗り、見えている残りを失われた分とする
const energyGraph = new ChartLine({
  canvasId: "energyGraph",
  showLegend: true,
  axes: [
    {
      id: "x",
      direction: "x",
      title: "",
      min: 0.5,
      max: 2.5,
      tickValues: BAR_POSITIONS,
      /** 棒の位置を、ブロックの有無で表示する */
      tickFormat: (value) =>
        value === BAR_POSITIONS[0] ? "ブロックなし" : "ブロックあり"
    },
    {
      id: "y",
      direction: "y",
      title: "エネルギー (kJ/m²)",
      titleFontSize: 10,
      max: Math.ceil(calculateWaveEnergy(MAX_AMPLITUDE)),
      tickStep: 1
    }
  ],
  datasets: [
    {
      label: "反射した分",
      color: REFLECTED_COLOR,
      fillColor: REFLECTED_COLOR,
      data: reflectedPoints,
      pointRadius: 0,
      borderWidth: 0
    },
    {
      label: "失われた分",
      color: LOST_COLOR,
      fillColor: LOST_COLOR,
      data: totalPoints,
      pointRadius: 0,
      borderWidth: 0
    }
  ]
});

/**
 * 棒の輪郭になる点を求める。
 * @param energies - ブロックなし・ありの順のエネルギー (kJ/m²)
 * @returns 左の棒から順に、左下・左上・右上・右下の点
 */
export function createBars(energies: number[]): ChartPoint[] {
  return energies.flatMap((y, i) => {
    const left = BAR_POSITIONS[i] - HALF_BAR;
    const right = BAR_POSITIONS[i] + HALF_BAR;
    return [
      { x: left, y: 0 },
      { x: left, y },
      { x: right, y },
      { x: right, y: 0 }
    ];
  });
}

/** 現在の設定をグラフに反映する。 */
export function updateGraph() {
  const conditions = [getCondition(false), getCondition(true)];
  const totals = conditions.map(({ amplitude }) =>
    calculateWaveEnergy(amplitude)
  );
  const reflected = conditions.map((condition) =>
    calculateWaveEnergy(
      condition.amplitude * calculateReflectionRatio(condition)
    )
  );
  reflectedPoints.splice(0, Infinity, ...createBars(reflected));
  totalPoints.splice(0, Infinity, ...createBars(totals));
  energyGraph.update();
}
