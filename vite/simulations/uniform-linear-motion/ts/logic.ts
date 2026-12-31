import { applyChartFont } from "@bicpema/lib/utils/font.js";
import { state } from "./state.js";
import {
  PX_PER_DISTANCE_UNIT,
  SCALE_MINOR_TICK_INTERVAL,
  SCALE_MAJOR_TICK_LINE_END_OFFSET,
  SCALE_MINOR_TICK_LINE_END_OFFSET,
  SCALE_LABEL_OFFSET,
  DEFAULT_SIMULATION_DURATION,
  CHART_TITLE_FONT_SIZE,
  CHART_LABEL_FONT_SIZE,
  TICK_LABEL_FONT_SIZE,
  YELLOW_CAR_COLOR,
  RED_CAR_COLOR
} from "./constants.js";
import { createLazyImporter } from "@bicpema/lib/utils/lazy-import.js";
import { getCanvasElement } from "@bicpema/lib/utils/dom.js";

const loadChart = createLazyImporter(() =>
  import("chart.js/auto").then((module) => module.default)
);
let Chart: typeof import("chart.js").Chart | null = null;
loadChart()
  .then((ChartCtor) => {
    applyChartFont(ChartCtor);
    Chart = ChartCtor;
  })
  .catch((error) => {
    // 失敗時はgraphDrawの`if (!Chart) return;`ガードによりグラフ描画のみが
    // スキップされ続けるため、ここではログ出力のみ行いunhandled rejectionを防ぐ。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error("Chart.jsの読み込みに失敗しました。", error);
  });

/**
 * スケールの表示をする。
 *
 * @param p - p5インスタンス
 * @param x - スケールのx座標
 * @param y - スケールのy座標
 * @param w - スケールの幅
 * @param h - スケールの高さ
 */
export function drawScale(p: p5, x: number, y: number, w: number, h: number) {
  p.fill(255);
  p.rect(x, y - h, w, h);
  p.fill(0);
  p.stroke(0);
  p.strokeWeight(1);
  for (let i = 0; i <= w; i += SCALE_MINOR_TICK_INTERVAL) {
    if (i % PX_PER_DISTANCE_UNIT === 0) {
      p.line(i, y - h, i, y - SCALE_MAJOR_TICK_LINE_END_OFFSET);
      p.text(i / PX_PER_DISTANCE_UNIT, i, y - SCALE_LABEL_OFFSET);
    } else {
      p.line(i, y - h, i, y - SCALE_MINOR_TICK_LINE_END_OFFSET);
    }
  }
}

/**
 * グラフを描画する。
 * Chart.jsの読み込みが完了するまでは描画をスキップする。
 * @param p - p5インスタンス
 */
export function graphDraw(p: p5) {
  if (!Chart) return;
  if (!state.YELLOW_CAR || !state.RED_CAR) return;
  let yellowCarData;
  let redCarData;
  let title;
  let verticalAxisLabel;
  let yMax;

  const yellowInput = p.select("#yellowCarSpeedInput");
  const redInput = p.select("#redCarSpeedInput");
  if (!yellowInput || !redInput) return;

  const YELLOW_CAR_SPEED = parseFloat(String(yellowInput.value()));
  const RED_CAR_SPEED = parseFloat(String(redInput.value()));

  yMax = Math.max(YELLOW_CAR_SPEED, RED_CAR_SPEED);

  if (state.graphData) {
    yellowCarData = state.YELLOW_CAR.xarr;
    redCarData = state.RED_CAR.xarr;
    title = "x-tグラフ";
    verticalAxisLabel = "移動距離 x (cm)";
    yMax *= DEFAULT_SIMULATION_DURATION;
  } else {
    yellowCarData = state.YELLOW_CAR.varr;
    redCarData = state.RED_CAR.varr;
    title = "v-tグラフ";
    verticalAxisLabel = "速度 v [cm/s]";
  }

  const ctx = getCanvasElement("graphCanvas");
  if (!ctx) return;

  if (state.graphChart) {
    state.graphChart.destroy();
  }

  const data = {
    datasets: [
      {
        label: "黄色い車のデータ",
        showLine: true,
        data: yellowCarData,
        pointRadius: 0,
        fill: true,
        borderColor: YELLOW_CAR_COLOR
      },
      {
        label: "赤い車のデータ",
        data: redCarData,
        showLine: true,
        pointRadius: 0,
        fill: true,
        borderColor: RED_CAR_COLOR
      }
    ]
  };
  const options: import("chart.js").ChartOptions<"scatter"> = {
    plugins: {
      title: {
        display: true,
        text: title,
        font: { size: CHART_TITLE_FONT_SIZE }
      },
      legend: {
        labels: { font: { size: CHART_LABEL_FONT_SIZE } }
      }
    },
    scales: {
      x: {
        min: 0,
        max: DEFAULT_SIMULATION_DURATION,
        ticks: { display: true, font: { size: TICK_LABEL_FONT_SIZE } },
        title: {
          display: true,
          text: "経過時間 t (s)",
          font: { size: CHART_LABEL_FONT_SIZE }
        }
      },
      y: {
        min: 0,
        max: yMax,
        ticks: { display: true, font: { size: TICK_LABEL_FONT_SIZE } },
        title: {
          display: true,
          text: verticalAxisLabel,
          font: { size: CHART_LABEL_FONT_SIZE }
        }
      }
    },
    animation: false,
    maintainAspectRatio: false
  };

  state.graphChart = new Chart(ctx, {
    type: "scatter",
    data,
    options
  });
}
