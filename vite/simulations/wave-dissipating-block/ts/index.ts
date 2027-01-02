// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { drawSimulation } from "./draw.js";
import { elCreate, initValue } from "./init.js";
import { syncLoop } from "./loop.js";
import { calculateWaveSpeed } from "./physics.js";
import { state } from "./state.js";

/** 1フレームで進める時間の上限 (s)。再開した直後やタブを切り替えた後に、時間が飛ぶのを防ぐ */
const MAX_FRAME_TIME = 0.05;

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false,
    panelSelector: "#p5Canvas"
  });
  let isSetupDone = false;
  let isFirstDraw = true;

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
    isSetupDone = true;
  };

  /** 再生中は波を進め、断面図を描く。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
    if (state.isPlaying) {
      state.travel +=
        calculateWaveSpeed(state.wavelength) *
        Math.min(p.deltaTime / 1000, MAX_FRAME_TIME);
    }
    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    syncLoop(p);
  };
};

new p5(sketch);
