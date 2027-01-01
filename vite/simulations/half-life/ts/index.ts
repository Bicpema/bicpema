import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import {
  settingInit,
  elementSelectInit,
  elementPositionInit,
  valueInit
} from "./init.js";
import { drawSimulation } from "./logic.js";
import { layoutDecayGraph } from "./graph.js";
import { ATOM_DIAGRAM_IMAGE_URL } from "@bicpema/lib/components/atom-diagram.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  /** 原子の画像を読み込む。 */
  p.preload = () => {
    state.img = p.loadImage(ATOM_DIAGRAM_IMAGE_URL);
  };

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    elementPositionInit(p);
    valueInit(p);
    layoutDecayGraph(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / 1000);
    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの位置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
    layoutDecayGraph(p);
  };
};

new p5(sketch);
