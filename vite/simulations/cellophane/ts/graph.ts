// graph.jsはChart.jsを使ったグラフの初期化・更新を行うファイルです。

import { applyChartFont } from "@bicpema/lib/utils/font.js";
import type { ChartDataset } from "chart.js";
import { state } from "./state.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";

// Chart.jsの型定義には`lineTension`（v2時代のオプション名。現行版では`tension`が
// 対応するが、既存の実行時挙動を変えないためオプション名はそのまま維持する）が
// 含まれていないため、余剰プロパティチェックを回避する目的でのみ型を拡張する。
type LineDataset = ChartDataset<"line", number[]> & { lineTension?: number };

// Chart.jsの動的importをモジュール読み込み時に開始する。p5のpreload()による
// CSVの取得と並行して読み込まれるため、setup()到達時には解決済みになる想定。
const loadChart = createLazyImporter(() =>
  import("chart.js/auto").then((module) => module.default)
);

/**
 * スペクトルのグラフを初期化する。
 * Chart.jsを動的importしてから生成する。読み込みに失敗した場合は初期化を中断する。
 */
export async function initGraph() {
  let Chart;
  try {
    Chart = await loadChart();
  } catch (error) {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error(
      "Chart.jsの読み込みに失敗したため、グラフを初期化できませんでした。",
      error
    );
    return;
  }
  const ctx = (
    document.getElementById("graphChart") as HTMLCanvasElement
  ).getContext("2d");

  applyChartFont(Chart);

  state.graphChart = new Chart(ctx!, {
    type: "line",
    data: {
      labels: state.waveLength,
      datasets: [
        {
          label: "入射光",
          data: state.lightSourceIntensity,
          borderColor: "rgba(0, 0, 0 ,1)",
          lineTension: 0.3
        } as LineDataset,
        {
          label: "出射光",
          data: state.intensity[0],
          fill: true,
          backgroundColor: "rgba(0,0,0,0.5)",
          borderColor: "rgba(0,0,0,1)",
          lineTension: 0.3
        } as LineDataset
      ]
    },
    options: {
      scales: {
        x: {
          display: true,
          title: { display: true, text: "波長 (nm)" }
        },
        y: {
          display: true,
          title: { display: true, text: "強度(a.u.)" },
          min: 0
        }
      },
      plugins: {
        title: { display: true, text: "スペクトル" }
      },
      animation: false,
      maintainAspectRatio: false
    }
  });

  // Chart.jsの動的import完了を待つ間にスライダーが操作されている可能性があるため、
  // 生成直後に現在のセロハン枚数へ同期する。
  updateGraph();
}

/**
 * セロハンの枚数に応じてスペクトルのグラフを更新する。
 */
export function updateGraph() {
  if (!state.graphChart) return;
  const index = Number(state.cellophaneCountSlider!.value()) - 1;

  state.graphChart.data.datasets[1].label =
    "出射光（セロハンテープが" + (index + 1) + "枚の時）";

  state.graphChart.data.datasets[1].data = state.intensity[index];

  state.graphChart.data.datasets[1].backgroundColor = `rgba(${state.rgb[index][0]},${state.rgb[index][1]},${state.rgb[index][2]},0.5)`;

  state.graphChart.data.datasets[1].borderColor = `rgba(${state.rgb[index][0]},${state.rgb[index][1]},${state.rgb[index][2]},1)`;

  state.graphChart.update();
}

/**
 * 測色標準観測者の等色関数のグラフを初期化する。
 * Chart.jsを動的importしてから生成する。読み込みに失敗した場合は初期化を中断する。
 */
export async function initCmfGraph() {
  let Chart;
  try {
    Chart = await loadChart();
  } catch (error) {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error(
      "Chart.jsの読み込みに失敗したため、グラフを初期化できませんでした。",
      error
    );
    return;
  }
  const ctx = (
    document.getElementById("cmfGraphChart") as HTMLCanvasElement
  ).getContext("2d");

  applyChartFont(Chart);

  state.cmfGraphChart = new Chart(ctx!, {
    type: "line",
    data: {
      labels: state.waveLength,
      datasets: [
        { label: "x(λ)", data: state.cmfr, borderColor: "rgba(255,0,0,1)" },
        { label: "y(λ)", data: state.cmfg, borderColor: "rgba(0,255,0,1)" },
        { label: "z(λ)", data: state.cmfb, borderColor: "rgba(0,0,255,1)" }
      ]
    },
    options: {
      scales: {
        x: {
          display: true,
          title: { display: true, text: "波長 (nm)" }
        },
        y: {
          display: true,
          title: { display: true, text: "強度(a.u.)" },
          min: 0
        }
      },
      plugins: {
        title: { display: true, text: "測色標準観測者の等色関数" }
      },
      animation: false,
      maintainAspectRatio: false
    }
  });
}
