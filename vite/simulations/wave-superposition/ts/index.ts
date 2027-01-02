// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { V_W } from "./constants.js";
import { drawSimulation, toWater } from "./draw.js";
import { moveObserver, startDrag } from "./element-function.js";
import { layoutPanel, refreshGraph } from "./graph.js";
import { elementSelectInit, settingInit } from "./init.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/** 1フレームで進める時間の上限 (s)。再開した直後やタブを切り替えた後に、時間が飛ぶのを防ぐ */
const MAX_FRAME_TIME = 0.05;

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();
  let isSetupDone = false;
  let isFirstDraw = true;

  /**
   * ポインターの位置を仮想座標で返す。
   * @returns 仮想座標
   */
  const pointer = () => ({
    x: (p.mouseX / p.width) * V_W,
    y: (p.mouseY / p.width) * V_W
  });

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    layoutPanel(p);
    elementSelectInit(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
    isSetupDone = true;
  };

  /** 再生中は時間を進め、水面とグラフを描く。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
    if (state.isPlaying) {
      state.time += Math.min(p.deltaTime / 1000, MAX_FRAME_TIME);
      refreshGraph();
    }
    drawSimulation(p);
  };

  /**
   * 水面を押した位置に観測点を移す。ボタンや設定パネルの操作では動かさない。
   * @param event - ブラウザのイベント
   */
  p.mousePressed = (event?: Event) => {
    const { canvas } = p as unknown as { canvas: HTMLCanvasElement };
    if (!isSetupDone || event?.target !== canvas) return;
    startDrag(pointer());
    syncLoop(p);
  };

  /** 観測点をドラッグで動かす。 */
  p.mouseDragged = () => {
    if (!state.isDragging) return;
    moveObserver(toWater(pointer()));
    syncLoop(p);
  };

  /** 観測点のドラッグを終える。 */
  p.mouseReleased = () => {
    state.isDragging = false;
  };

  /** ウィンドウサイズの変更に合わせて、キャンバスとグラフの大きさを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    layoutPanel(p);
    // 水面の幅が狭くなったときに、観測点を水面の中に戻す
    moveObserver(state.observer);
    syncLoop(p);
  };
};

new p5(sketch);
