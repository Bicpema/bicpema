// logic.tsはシミュレーションの描画処理と物理更新専用のファイルです。

import { applyChartFont } from "@bicpema/lib/utils/font.js";
import p5 from "p5";
import { state, FPS } from "./state.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import { getCanvasElement } from "@bicpema/lib/utils/dom.js";

const loadChart = createLazyImporter(() =>
  import("chart.js/auto").then((module) => module.default)
);

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  state.spring1!.draw(p);
  state.spring2!.draw(p);
  if (state.clickedCount === true) {
    state.count++;
    if (state.count % 6 === 0) {
      state.countData.push(state.count / FPS);
      state.data1.push(p.height / 4 - state.spring1!.posy);
      state.data2.push(p.height / 4 - state.spring2!.posy);
      updateCharts();
    }
  }
  p.line(0, p.height / 2, p.width, p.height / 2);
}

/**
 * 上下2つのばねの変位グラフをChart.jsで初期化する（初回セットアップ・リセット時に呼び出す）。
 * Chart.jsを動的importしてから生成する。読み込みに失敗した場合はグラフの初期化を中断する。
 */
export async function initCharts() {
  let Chart;
  try {
    Chart = await loadChart();
    applyChartFont(Chart);
  } catch (error) {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error(
      "Chart.jsの読み込みに失敗したため、グラフを初期化できませんでした。",
      error
    );
    return;
  }
  if (state.chart1) {
    state.chart1.destroy();
  }
  if (state.chart2) {
    state.chart2.destroy();
  }
  const ctx1 = getCanvasElement("chart1");
  if (!ctx1) return;
  state.chart1 = new Chart(ctx1, {
    type: "line",
    data: {
      labels: state.countData,
      datasets: [
        {
          label: "ばね1の位置の時間変化",
          data: state.data1,
          backgroundColor: "rgb(255,0,0)",
          borderColor: "rgb(255,0,0)"
        }
      ]
    },
    options: {
      animation: false
    }
  });
  const ctx2 = getCanvasElement("chart2");
  if (!ctx2) return;
  state.chart2 = new Chart(ctx2, {
    type: "line",
    data: {
      labels: state.countData,
      datasets: [
        {
          label: "ばね2の位置の時間変化",
          data: state.data2,
          backgroundColor: "rgb(0,0,255)",
          borderColor: "rgb(0,0,255)"
        }
      ]
    },
    options: {
      animation: false
    }
  });
}

/**
 * グラフの描画内容を最新のデータに更新する（destroy/再生成せずChart.jsのupdate()で反映する）。
 */
function updateCharts() {
  if (state.chart1) {
    state.chart1.update();
  }
  if (state.chart2) {
    state.chart2.update();
  }
}
