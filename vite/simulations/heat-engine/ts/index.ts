import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { elementPositionInit } from "./init.js";
import { drawChamber, animateCycle } from "./logic.js";
import "../../../css/tailwind.css";
import { FLAME_IMAGE_URL } from "@bicpema/lib/components/flame.js";
import { ICE_IMAGE_URL } from "@bicpema/lib/components/ice.js";
import { WEIGHT_IMAGE_URL } from "@bicpema/lib/components/weight.js";

const canvasController = new BicpemaCanvasController();

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  /** 炎・おもり・氷の画像を読み込む。 */
  p.preload = () => {
    state.img_flame = p.loadImage(FLAME_IMAGE_URL);
    state.img_weight = p.loadImage(WEIGHT_IMAGE_URL);
    state.img_ice = p.loadImage(ICE_IMAGE_URL);
  };

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elementPositionInit(p);
  };

  let isFirstDraw = true;

  /** 毎フレーム、シリンダーを描画して熱機関のサイクルを進める。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / 1000);
    p.background(250);
    drawChamber(p);
    animateCycle(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの位置を再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
  };
};

new p5(sketch);
