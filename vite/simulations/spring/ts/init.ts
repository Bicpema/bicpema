// init.tsは初期処理専用のファイルです。

import type p5 from "p5";
import { state, FPS } from "./state.js";
import { Spring } from "./class.js";
import { resetGraphs } from "./graph.js";
import { computeLayout, BALL_RADIUS_RATIO } from "./layout.js";
import {
  moveButtonAction,
  resetButtonAction,
  normalizeInputs
} from "./element-function.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindStartStopControls } from "@bicpema/lib/ui/play-controls.js";

/** ナビゲーションバーの高さ（px）。グラフDOM要素の位置決めに使用する。 */
const NAV_HEIGHT = 60;

/**
 * DOM要素の生成とイベントリスナーの設定を行う。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  bindStartStopControls(p, {
    startSelector: "#startButton",
    stopSelector: "#stopButton",
    resetSelector: "#resetButton",
    onStart: moveButtonAction,
    onStop: moveButtonAction,
    /** シミュレーションをリセットする。 */
    onReset: () => resetButtonAction(p)
  });
  initModal({
    openSelectors: ".js-settings-modal-open",
    modalSelector: "#simulationSettingModal",
    closeSelectors: ".js-modal-close"
  });

  state.konstantInput1 = p.select("#konstantButton1");
  state.combiInput1 = p.select("#combiButton1");
  state.weightInput1 = p.select("#weightButton1");
  state.amplitudeInput1 = p.select("#amplitudeButton1");
  state.konstantInput2 = p.select("#konstantButton2");
  state.combiInput2 = p.select("#combiButton2");
  state.weightInput2 = p.select("#weightButton2");
  state.amplitudeInput2 = p.select("#amplitudeButton2");
  for (const input of [
    state.konstantInput1,
    state.weightInput1,
    state.amplitudeInput1,
    state.konstantInput2,
    state.weightInput2,
    state.amplitudeInput2
  ]) {
    input!.changed(normalizeInputs);
  }

  state.graph1 = p.createElement("div");
  state.graph2 = p.createElement("div");
  state.graphCanvas1 = p.createElement("canvas");
  state.graphCanvas2 = p.createElement("canvas");
  state.graphCanvas1.parent(state.graph1);
  state.graphCanvas2.parent(state.graph2);
}

/**
 * canvasサイズに依存する画像サイズを再計算する（リサイズ時にも呼ぶため、シミュレーションの状態は変更しない）。
 * @param p - p5インスタンス
 */
export function resizeImages(p: p5) {
  state.springImage!.resize(p.width / 20, p.height / 4);
  state.ballImage!.resize(p.height * BALL_RADIUS_RATIO * 2, 0);
}

/**
 * グラフ用DOM要素のサイズ・位置を設定する。
 * @param p - p5インスタンス
 */
export function layoutGraphs(p: p5) {
  // ChartLineは親要素の高さに合わせる。ばねの区画にそろえると、下のグラフは右下の設定ボタンに重ならない
  const height = computeLayout(p.height, []).sectionHeight;
  state.graph1!.size(p.width / 2, height).position(p.width / 2, NAV_HEIGHT);
  state.graphCanvas1!.id("chart1");
  state
    .graph2!.size(p.width / 2, height)
    .position(p.width / 2, NAV_HEIGHT + height);
  state.graphCanvas2!.id("chart2");
}

/**
 * シミュレーションの初期値を設定する。
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  resizeImages(p);
  state.clickedCount = false;
  state.count = 0;
  p.frameRate(FPS);
  normalizeInputs();
  state.spring1 = new Spring(
    state.konstantInput1!.value(),
    state.weightInput1!.value(),
    state.combiInput1!.value(),
    state.amplitudeInput1!.value(),
    1
  );
  state.spring2 = new Spring(
    state.konstantInput2!.value(),
    state.weightInput2!.value(),
    state.combiInput2!.value(),
    state.amplitudeInput2!.value(),
    2
  );
  resetGraphs();
}
