// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { CANVAS_VIRTUAL_WIDTH } from "./constants.js";
import { elementSelectInit, settingInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { advanceTime, syncLoop } from "./loop.js";
import { state } from "./state.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();
  let isFirstDraw = true;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
  };

  /** 時刻を進めて、断面と波形を描画する。 */
  p.draw = () => {
    advanceTime(p.deltaTime / 1000);
    p.background(255);
    p.scale(p.width / CANVAS_VIRTUAL_WIDTH);
    drawSimulation(p);
    // 最後まで再生したら描画ループを止める
    if (!state.isPlaying) p.noLoop();

    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    syncLoop(p);
  };
};

new p5(sketch);
