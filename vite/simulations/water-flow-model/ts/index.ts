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
import { rotateView } from "./view.js";
import { SCENE } from "./water-model.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  // 縦長の画面でも文字を読めるよう、比率を固定せず画面の向きで配置を変える
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false,
    is3D: true
  });
  let isFirstDraw = true;
  /** ドラッグ中の、直前のマウスの位置 */
  let dragFrom: { x: number; y: number } | null = null;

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

  /** 水流モデルの上で押したら、見る向きを変えるドラッグを始める。 */
  p.mousePressed = (event?: Event) => {
    // 設定パネルやボタンの操作では動かさない
    if (
      event?.target !== (p as unknown as { canvas: HTMLCanvasElement }).canvas
    ) {
      return;
    }
    const { water, scale, offsetX, offsetY } = state.layout;
    const x = (p.mouseX - offsetX) / scale - water.x;
    const y = (p.mouseY - offsetY) / scale - water.y;
    if (x >= 0 && x <= SCENE.width && y >= 0 && y <= SCENE.height) {
      dragFrom = { x: p.mouseX, y: p.mouseY };
    }
  };

  /** ドラッグした距離に応じて、水流モデルを見る向きを変える。 */
  p.mouseDragged = () => {
    if (!dragFrom) return;
    const { scale } = state.layout;
    state.view = rotateView(
      state.view,
      (p.mouseX - dragFrom.x) / scale,
      (p.mouseY - dragFrom.y) / scale
    );
    dragFrom = { x: p.mouseX, y: p.mouseY };
    syncLoop(p);
  };

  /** ドラッグを終了する。 */
  p.mouseReleased = () => {
    dragFrom = null;
  };

  /** ウィンドウサイズの変更に合わせて、キャンバスと配置を再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
    syncLoop(p);
  };
};

new p5(sketch);
