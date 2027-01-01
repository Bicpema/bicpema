import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue } from "./init.js";
import { drawSlopeScene } from "./logic.js";
import { V_W } from "./constants.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  let isSetupDone = false;

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = async () => {
    // 地面の画像を読み込む（読み込みに失敗した場合は使用しない）
    state.groundImg = await p.loadImage(GROUND_IMAGE_URL).catch(() => null);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / V_W);
    drawSlopeScene(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
