// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { drawSimulation } from "./draw.js";
import { layoutGraphs, recordGraphs } from "./graph.js";
import { elCreate, initValue } from "./init.js";
import { advance } from "./logic.js";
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

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elCreate(p);
    layoutGraphs(p);
    initValue(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
    isSetupDone = true;
  };

  /** 再生中は時間を進め、回路を描く。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
    if (state.isPlaying) {
      advance(Math.min(p.deltaTime / 1000, MAX_FRAME_TIME));
      recordGraphs();
    }
    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとグラフの大きさを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    layoutGraphs(p);
    syncLoop(p);
  };
};

new p5(sketch);
