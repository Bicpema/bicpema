// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { settingInit, elementSelectInit, valueInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { RED_BUTTON_IMAGE_URL } from "@bicpema/lib/components/red-button.js";
import { WAVE_MACHINE_STAND_IMAGE_URL } from "@bicpema/lib/components/wave-machine-stand.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });

  /** ストッパーとボタンの画像を読み込む。 */
  p.preload = () => {
    state.stopper = p.loadImage(WAVE_MACHINE_STAND_IMAGE_URL);
    state.button = p.loadImage(RED_BUTTON_IMAGE_URL);
  };

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    valueInit(p);
  };

  let isFirstDraw = true;

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスと初期値を再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    valueInit(p);
  };
};

new p5(sketch);
