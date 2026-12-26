import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { state } from "./state.js";
import { elCreate, initValue, FPS } from "./init.js";
import {
  drawSimulation,
  handleMousePressed,
  handleMouseReleased
} from "./logic.js";
import { BUOYANT_CYLINDER_IMAGE_URL } from "@bicpema/lib/components/buoyant-cylinder.js";
import { TANK_IMAGE_URL } from "@bicpema/lib/components/tank.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  /** 水槽と物体の画像を読み込む。 */
  p.preload = () => {
    state.tankImage = p.loadImage(TANK_IMAGE_URL);
    state.cylinderImage = p.loadImage(BUOYANT_CYLINDER_IMAGE_URL);
  };

  /** キャンバスとDOM要素を生成し、フレームレートや設定モーダルなどの初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    p.frameRate(FPS);
    p.textAlign(p.CENTER, p.CENTER);
    p.loop();
    initModal({
      openSelectors: "#settingsButton",
      modalSelector: "#simulationSettingModal",
      closeSelectors: "#simulationSettingModal .js-modal-close"
    });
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

  /** マウスが物体上で押されたとき、物体のドラッグを開始する。 */
  p.mousePressed = () => {
    handleMousePressed(p);
  };

  /** マウスボタンが離されたとき、物体のドラッグを終了する。 */
  p.mouseReleased = () => {
    handleMouseReleased(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスサイズを再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
