// graph.jsはグラフ描画専用のファイルです。

import { applyChartFont } from "@bicpema/lib/utils/font.js";
import type { ChartConfiguration, ChartOptions } from "chart.js";
import { state } from "./state.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import { getCanvasElement } from "@bicpema/lib/utils/dom.js";
import {
  WAVELENGTH_MIN,
  WAVELENGTH_MAX,
  GRAPH_LABEL_FONT_SIZE,
  GRAPH_TITLE_FONT_SIZE,
  GRAPH_TICK_FONT_SIZE
} from "./constants.js";

// Chart.jsの動的importをモジュール読み込み時に開始する。p5のpreload()による
// CSV/画像の取得と並行して読み込まれるため、setup()到達時には解決済みになる想定。
const loadChart = createLazyImporter(() =>
  import("chart.js/auto").then((module) => {
    const ChartCtor = module.default;
    // グラフの背景が暗い配色(body: bg-neutral-900)の上に透明で表示されるため、
    // Chart.jsの既定の文字色(#666、白背景向け)のままだとコントラスト不足で見えづらい。
    // 暗い背景でも視認できる明るい色に変更する。
    ChartCtor.defaults.color = "#e5e5e5";
    return ChartCtor;
  })
);
let Chart: typeof import("chart.js").Chart | null = null;
loadChart()
  .then((ChartCtor) => {
    applyChartFont(ChartCtor);
    Chart = ChartCtor;
  })
  .catch((error) => {
    // 失敗時はdrawSpectrumGraph等の`if (!Chart) return;`ガードによりグラフ描画のみが
    // スキップされ続けるため、ここではログ出力のみ行いunhandled rejectionを防ぐ。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error("Chart.jsの読み込みに失敗しました。", error);
  });

/**
 * Chart.jsの読み込みが完了しているかを返す。
 * @returns 読み込み済みならtrue
 */
export function isChartReady() {
  return Chart !== null;
}

/**
 * HSV色空間分布の場合について、スペクトルのグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 */
export function drawSpectrumGraph() {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }
  //データ
  const mainData = {
    labels: state.waveLengthArr!,
    datasets: [
      {
        label: "シミュレーションのスペクトル", //options.legend で凡例の表示・非表示を設定できる
        data: state.osArr!,
        backgroundColor:
          "rgba(" +
          state.rAfter +
          "," +
          state.gAfter +
          "," +
          state.bAfter +
          ",0.5)", //点の色
        borderColor:
          "rgba(" +
          state.rAfter +
          "," +
          state.gAfter +
          "," +
          state.bAfter +
          ",1)",
        pointRadius: 0,
        fill: "start",
        showLine: true
      },
      {
        label: "1枚目の偏光板を透過した時のスペクトル", //options.legend で凡例の表示・非表示を設定できる
        data: state.osArrOrigin!,
        backgroundColor:
          "rgba(" +
          state.rBefore +
          "," +
          state.gBefore +
          "," +
          state.bBefore +
          ",0.5)", //点の色
        borderColor:
          "rgba(" +
          state.rBefore +
          "," +
          state.gBefore +
          "," +
          state.bBefore +
          ",1)",
        pointRadius: 0,
        fill: "start",
        showLine: true
      }
    ]
  };

  //グラフの表示設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: {
        labels: {
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        }
      },
      title: {
        display: true,
        text: "1枚目の偏光板を透過した後とシミュレーションのスペクトルの比較",
        font: {
          size: GRAPH_TITLE_FONT_SIZE
        }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "波長 (nm)",
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        },
        max: WAVELENGTH_MAX,
        min: WAVELENGTH_MIN,
        ticks: {
          font: {
            size: GRAPH_TICK_FONT_SIZE
          }
        }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "強度(a.u.)",
          font: {
            size: GRAPH_LABEL_FONT_SIZE
          }
        },
        max: 1,
        min: 0,
        ticks: {
          font: {
            size: GRAPH_TICK_FONT_SIZE
          }
        }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  //canvasにグラフを描画
  //Chart.Scatter() で散布図になる
  const mainCtx = getCanvasElement("mainSpectrumGraph");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}

/**
 * 色相・彩度の平面上に1点をプロットしたグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 * @param x1 - プロットする点のx座標
 * @param y1 - プロットする点のy座標
 */
export function drawGraph2_1(x1: number, y1: number) {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }

  // 2次元データを格納する配列
  // 2次元データの例（x, y のペア）
  const osArr: { x: number; y: number }[] = [{ x: x1, y: y1 }]; // 実際のデータに置き換えてください

  // 円のデータを作成（360分割）
  const circleArr: { x: number; y: number }[] = [];
  for (let theta = 0; theta < 2 * Math.PI; theta += Math.PI / 180) {
    // 1度刻み
    circleArr.push({ x: Math.cos(theta), y: Math.sin(theta) });
  }

  // データ設定
  const mainData = {
    datasets: [
      {
        label: "各層の色座標(円の外側程鮮やかS=1)",
        data: osArr,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        borderColor: "rgba(200, 200, 200, 1)",
        pointRadius: 5,
        showLine: false
      },
      {
        label: "HSV色空間の境界",
        data: circleArr,
        borderColor: "red",
        borderWidth: 2,
        showLine: true, // 線として描画
        fill: false,
        pointRadius: 0 // 点を非表示
      }
    ]
  };

  // グラフのオプション設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: { labels: { font: { size: GRAPH_LABEL_FONT_SIZE } } },
      title: {
        display: true,
        text: "HSV色空間上での各層の色",
        font: { size: GRAPH_TITLE_FONT_SIZE }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "x",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "y",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  const mainCtx = getCanvasElement("mainSpectrumGraph0");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}

/**
 * 各組の色相・彩度を平面上にプロットしたグラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 */
export function drawGraph2() {
  if (!Chart) return;
  if (typeof state.mainChartObj !== "undefined" && state.mainChartObj) {
    state.mainChartObj.destroy();
  }

  // 2次元データを格納する配列
  const osArr: { x: number; y: number }[] = [];
  for (let i = 0; i < state.colabNum!; i++) {
    const x2 = state.sAfterak![i] * Math.cos(state.hAfterak![i]);
    const y2 = state.sAfterak![i] * Math.sin(state.hAfterak![i]);

    osArr.push({ x: x2, y: y2 });
  }

  // 円のデータを作成（360分割）
  const circleArr: { x: number; y: number }[] = [];
  for (let theta = 0; theta < 2 * Math.PI; theta += Math.PI / 180) {
    // 1度刻み
    circleArr.push({ x: Math.cos(theta), y: Math.sin(theta) });
  }

  // データ設定
  const mainData = {
    datasets: [
      {
        label: "各層の色座標(円の外側程鮮やかS=1)",
        data: osArr,
        backgroundColor: "rgba(0, 0, 0, 0.5)",
        borderColor: "rgba(200, 200, 200, 1)",
        pointRadius: 5,
        showLine: false
      },
      {
        label: "HSV色空間の境界",
        data: circleArr,
        borderColor: "red",
        borderWidth: 2,
        showLine: true, // 線として描画
        fill: false,
        pointRadius: 0 // 点を非表示
      }
    ]
  };

  // グラフのオプション設定
  const mainOptions: ChartOptions<"scatter"> = {
    plugins: {
      legend: { labels: { font: { size: GRAPH_LABEL_FONT_SIZE } } },
      title: {
        display: true,
        text: "HSV色空間上での各層の色",
        font: { size: GRAPH_TITLE_FONT_SIZE }
      }
    },
    responsive: true,
    maintainAspectRatio: false,
    animation: false,
    scales: {
      x: {
        display: true,
        title: {
          display: true,
          text: "x",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      },
      y: {
        display: true,
        title: {
          display: true,
          text: "y",
          font: { size: GRAPH_LABEL_FONT_SIZE }
        },
        max: 1,
        min: -1,
        ticks: { font: { size: GRAPH_TICK_FONT_SIZE }, stepSize: 0.1 }
      }
    }
  };

  const mainChartsetup: ChartConfiguration<"scatter"> = {
    type: "scatter",
    data: mainData,
    options: mainOptions
  };

  const mainCtx = getCanvasElement("mainSpectrumGraph0");
  state.mainChartObj = new Chart(mainCtx!, mainChartsetup);
}
