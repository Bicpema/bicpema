// graph.tsはスペクトルと等色関数のグラフ（ChartLine）専用のファイルです。

import {
  ChartLine,
  type ChartLineDataset,
  type ChartPoint
} from "@bicpema/lib/components/chart-line.js";
import { state } from "./state.js";

/**
 * 波長ごとの値を点列にする。
 * @param values - 波長ごとの値
 * @returns 点列
 */
function toPoints(values: readonly (number | string)[]): ChartPoint[] {
  // CSVの配列は添字1から始まるため、空き要素を飛ばすflatMapを使う
  return state.waveLength.flatMap((waveLength, i) => [
    { x: Number(waveLength), y: Number(values[i]) }
  ]);
}

/**
 * 波長を横軸にしたグラフを生成する。CSVの読み込み後に呼び出す。
 * @param canvasId - canvas要素のID
 * @param title - タイトル
 * @param datasets - データセット
 * @returns グラフ
 */
function createSpectrumChart(
  canvasId: string,
  title: string,
  datasets: ChartLineDataset[]
) {
  const waveLengths = state.waveLength.flatMap((w) => [Number(w)]);
  return new ChartLine({
    canvasId,
    title,
    showLegend: true,
    axes: [
      {
        id: "x",
        direction: "x",
        title: "波長 (nm)",
        min: Math.min(...waveLengths),
        max: Math.max(...waveLengths)
      },
      { id: "y", direction: "y", title: "強度(a.u.)", min: 0 }
    ],
    datasets
  });
}

/** セロハン枚数に応じて書き換える出射光のデータセット */
const transmitted: ChartLineDataset = {
  label: "出射光",
  data: [],
  pointRadius: 0,
  tension: 0.3
};
let spectrumChart: ChartLine | null = null;

/**
 * スペクトルのグラフを初期化する。
 */
export function initGraph() {
  spectrumChart = createSpectrumChart("graphChart", "スペクトル", [
    {
      label: "入射光",
      color: "black",
      data: toPoints(state.lightSourceIntensity),
      pointRadius: 0,
      tension: 0.3
    },
    transmitted
  ]);
  updateGraph();
}

/**
 * セロハンの枚数に応じてスペクトルのグラフを更新する。
 */
export function updateGraph() {
  if (!spectrumChart) return;
  const index = Number(state.cellophaneCountSlider!.value()) - 1;
  const rgb = state.rgb[index].join(",");

  transmitted.label = `出射光（セロハンテープが${index + 1}枚の時）`;
  transmitted.data = toPoints(state.intensity[index]);
  transmitted.color = `rgb(${rgb})`;
  transmitted.fillColor = `rgba(${rgb},0.5)`;
  spectrumChart.update();
}

/**
 * 測色標準観測者の等色関数のグラフを初期化する。
 */
export function initCmfGraph() {
  createSpectrumChart("cmfGraphChart", "測色標準観測者の等色関数", [
    {
      label: "x(λ)",
      color: "rgb(255,0,0)",
      data: toPoints(state.cmfr),
      pointRadius: 0
    },
    {
      label: "y(λ)",
      color: "rgb(0,255,0)",
      data: toPoints(state.cmfg),
      pointRadius: 0
    },
    {
      label: "z(λ)",
      color: "rgb(0,0,255)",
      data: toPoints(state.cmfb),
      pointRadius: 0
    }
  ]).update();
}
