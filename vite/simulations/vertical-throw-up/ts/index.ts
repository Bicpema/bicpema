import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue, FPS } from "./init.js";
import { CANVAS_VIRTUAL_WIDTH } from "./constants.js";
import { BROWN_BALL_IMAGE_URL } from "@bicpema/lib/components/brown-ball.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  let isSetupDone = false;

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = async () => {
    // 地面・ボールの画像を読み込む
    [state.groundImage, state.ballImage] = await Promise.all([
      loadImageSafely(p, GROUND_IMAGE_URL),
      loadImageSafely(p, BROWN_BALL_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、ボールの位置を更新して描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.background(255);
    const { ball } = state;
    if (ball) {
      ball.update(1 / FPS);
    }
    p.scale(p.width / CANVAS_VIRTUAL_WIDTH);
    if (ball) {
      ball.display(p, (CANVAS_VIRTUAL_WIDTH * p.height) / p.width);
    }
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
