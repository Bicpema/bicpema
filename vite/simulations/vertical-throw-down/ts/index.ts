import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue, FPS } from "./init.js";
import { BROWN_BALL_IMAGE_URL } from "@bicpema/lib/components/brown-ball.js";
import { BUILDING_IMAGE_URL } from "@bicpema/lib/components/building.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    panelSelector: "#simPanel"
  });

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = async () => {
    // ビル・地面・ボールの画像を読み込む
    [state.tallBuildingImage, state.groundImage, state.ballImage] =
      await Promise.all([
        loadImageSafely(p, BUILDING_IMAGE_URL),
        loadImageSafely(p, GROUND_IMAGE_URL),
        loadImageSafely(p, BROWN_BALL_IMAGE_URL)
      ]);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、ボールの位置を更新して描画し、ボールが動いている間はグラフを更新する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.background(255);
    const { ball, graph } = state;
    if (ball) {
      const wasMoving = ball.isMoving;
      ball.update(1 / FPS);
      p.scale(p.width / 1000);
      ball.display(p, (1000 * p.height) / p.width);

      // 動いているときは毎フレーム更新、停止した瞬間も1回更新
      if (wasMoving && graph) {
        graph.updateGraph();
      }
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバスを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
