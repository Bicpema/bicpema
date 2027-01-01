// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import {
  createCanvas,
  elementSelectInit,
  elementPositionInit,
  updateUsableHeight,
  CANVAS_HEIGHT_RATIO
} from "./init.js";
import {
  onStartClick,
  onStopClick,
  onResetButtonClick
} from "./element-function.js";
import { resetSimulationState, updateLayout, drawSimulation } from "./logic.js";
import { syncLoop } from "./loop.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { bindStartStopControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  let isFirstDraw = true;

  let isSetupDone = false;

  /** キャンバスとDOM要素を生成し、状態の初期化と開始・一時停止・リセットボタンの設定を行う。 */
  p.setup = () => {
    createCanvas(p);
    elementSelectInit(p);
    resetSimulationState(p);
    elementPositionInit(p);

    const { startButton, stopButton, resetButton } = bindStartStopControls(p, {
      startSelector: "#startButton",
      stopSelector: "#stopButton",
      resetSelector: "#resetButton",
      /** 開始ボタンが押されたときに再生を始める。 */
      onStart: () => {
        onStartClick();
        syncLoop(p);
      },
      /** 一時停止ボタンが押されたときに再生を止める。 */
      onStop: () => {
        onStopClick();
        syncLoop(p);
      },
      /** リセットボタンが押されたときにシミュレーションを初期状態に戻す。 */
      onReset: () => {
        onResetButtonClick(p);
        syncLoop(p);
      }
    });
    state.startButton = startButton;
    state.stopButton = stopButton.hide();
    state.resetButton = resetButton;
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
    isSetupDone = true;
  };

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバス・レイアウト・DOMの位置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    updateUsableHeight(p);
    p.resizeCanvas(p.windowWidth, state.usableHeight * CANVAS_HEIGHT_RATIO);
    updateLayout(p);
    elementPositionInit(p);
    syncLoop(p);
  };
};

new p5(sketch);
