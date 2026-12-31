import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue, FPS } from "./init.js";
import { describeFreeFall } from "./description.js";
import { syncLoop } from "./loop.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { BROWN_BALL_IMAGE_URL } from "@bicpema/lib/components/brown-ball.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  /** 地面・ボールの画像を読み込む。 */
  p.preload = () => {
    state.groundImage = p.loadImage(GROUND_IMAGE_URL);
    state.ballImage = p.loadImage(BROWN_BALL_IMAGE_URL);
  };

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
  };

  let isFirstDraw = true;
  let description = "";

  /** 毎フレーム、ボールの位置を更新して描画し、必要に応じてグラフを更新する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.background(255);
    const ball = state.ball;
    if (!ball) return;
    ball.update(1 / FPS);
    // 説明文は変化したときだけ反映する
    const nextDescription = describeFreeFall(ball);
    if (nextDescription !== description) {
      description = nextDescription;
      p.describe(description);
    }
    p.scale(p.width / 1000);
    ball.display(p, (1000 * p.height) / p.width, {
      ballImage: state.ballImage,
      groundImage: state.groundImage
    });

    if (ball.isMoving && state.graphVisible) {
      state.graph?.updateGraph();
    }

    // 着地などで運動が終わったら描画ループを止める
    if (!ball.isMoving) p.noLoop();
  };

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    syncLoop(p);
  };
};

new p5(sketch);
