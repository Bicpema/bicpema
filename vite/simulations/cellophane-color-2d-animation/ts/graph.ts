// graph.tsはスペクトルのグラフ（ChartLine）専用のファイルです。

import {
  ChartLine,
  type ChartLineDataset
} from "@bicpema/lib/components/chart-line.js";
import { state } from "./state.js";
import { WAVELENGTH_MIN, WAVELENGTH_MAX } from "./constants.js";

/** 描画のたびに色とデータを書き換えるデータセット */
const createDataset = (label: string): ChartLineDataset => ({
  label,
  data: [],
  pointRadius: 0
});
const simulated = createDataset("シミュレーションのスペクトル");
const original = createDataset("1枚目の偏光板を透過した時のスペクトル");

// グラフは暗い背景（body: bg-neutral-900）の上に表示するため、文字とグリッドを明るい色にする
const chart = new ChartLine({
  canvasId: "mainSpectrumGraph",
  title: "1枚目の偏光板を透過した後とシミュレーションのスペクトルの比較",
  showLegend: true,
  textColor: "#e5e5e5",
  gridColor: "rgba(229, 229, 229, 0.15)",
  axes: [
    {
      id: "x",
      direction: "x",
      title: "波長 (nm)",
      min: WAVELENGTH_MIN,
      max: WAVELENGTH_MAX
    },
    { id: "y", direction: "y", title: "強度(a.u.)", max: 1 }
  ],
  datasets: [simulated, original]
});

/**
 * データセットへスペクトルと色を設定する。
 * @param dataset - 設定先
 * @param values - 波長ごとの強度
 * @param rgb - 透過光の色
 */
function apply(
  dataset: ChartLineDataset,
  values: readonly number[],
  rgb: readonly unknown[]
) {
  dataset.data = state.waveLengthArr!.map((x, i) => ({ x, y: values[i] }));
  dataset.color = `rgb(${rgb.join(",")})`;
  dataset.fillColor = `rgba(${rgb.join(",")},0.5)`;
}

/**
 * 1枚目の偏光板を透過した後とシミュレーションのスペクトルの比較グラフを描画する。
 */
export function drawSpectrumGraph() {
  apply(simulated, state.osArr!, [state.rAfter, state.gAfter, state.bAfter]);
  apply(original, state.osArrOrigin!, [
    state.rBefore,
    state.gBefore,
    state.bBefore
  ]);
  chart.update();
}
