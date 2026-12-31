// graph.ts はばねの変位グラフ（ChartLine）専用のファイルです。

import {
  ChartLine,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";

/**
 * ばね1本分の変位の時間変化グラフを生成する。
 * @param number - ばねの番号
 * @param color - 線の色
 * @returns グラフとそのデータ
 */
function createGraph(number: number, color: string) {
  const data: ChartPoint[] = [];
  const chart = new ChartLine({
    canvasId: `chart${number}`,
    showLegend: true,
    axes: [
      { id: "x", direction: "x", title: "時間 t (s)" },
      { id: "y", direction: "y", title: "位置" }
    ],
    datasets: [{ label: `ばね${number}の位置の時間変化`, color, data }]
  });
  return { chart, data };
}

const graphs = [
  createGraph(1, "rgb(255, 0, 0)"),
  createGraph(2, "rgb(0, 0, 255)")
];

/**
 * 2本のばねの変位を1点ずつ追加して、グラフを更新する。
 * @param time - 経過時間（秒）
 * @param positions - 上下のばねの変位
 */
export function addGraphPoint(time: number, positions: [number, number]) {
  graphs.forEach(({ chart, data }, i) => {
    data.push({ x: time, y: positions[i] });
    chart.update();
  });
}

/**
 * グラフのデータを消去する（初回セットアップ・リセット時に呼び出す）。
 */
export function resetGraphs() {
  for (const { chart } of graphs) {
    chart.reset();
    chart.update();
  }
}
