// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { updateIvGraph } from "./graph.js";
import { elementPositionInit, elementSelectInit, FPS } from "./init.js";
import { drawSimulation, updateFlow } from "./logic.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  // 縦長の画面でも文字を読めるよう、比率を固定せず画面の向きで配置を変える
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });
  let isFirstDraw = true;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    p.frameRate(FPS);
    elementSelectInit(p);
    elementPositionInit(p);
    updateIvGraph();
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
  };

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (state.isRunning) updateFlow(1 / FPS);
    drawSimulation(p);

    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
  };

  /** ウィンドウサイズの変更に合わせて、キャンバスと配置を再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
    syncLoop(p);
  };
};

new p5(sketch);
