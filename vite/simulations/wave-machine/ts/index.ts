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
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = async () => {
    // ストッパーとボタンの画像を読み込む
    [state.stopper, state.button] = await Promise.all([
      loadImageSafely(p, WAVE_MACHINE_STAND_IMAGE_URL),
      loadImageSafely(p, RED_BUTTON_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    valueInit(p);
    isSetupDone = true;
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
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    valueInit(p);
  };
};

new p5(sketch);
