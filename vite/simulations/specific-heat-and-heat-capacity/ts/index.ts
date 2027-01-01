import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { settingInit, elCreate, initValue } from "./init.js";
import { drawSimulation } from "./logic.js";
import { layoutHeatGraph } from "./graph.js";
import { GAS_BURNER_IMAGE_URL } from "@bicpema/lib/components/gas-burner.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  /** ガスバーナーの画像を読み込む。 */
  p.preload = () => {
    state.burnerImg = p.loadImage(GAS_BURNER_IMAGE_URL);
  };

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    settingInit(p, canvasController);
    elCreate(p);
    initValue(p);
    layoutHeatGraph(p);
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

  /** ウィンドウサイズの変更に合わせてキャンバスを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    layoutHeatGraph(p);
  };
};

new p5(sketch);
