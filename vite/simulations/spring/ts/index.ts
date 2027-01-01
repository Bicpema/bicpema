// index.tsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { elCreate, initValue, resizeImages, layoutGraphs } from "./init.js";
import { drawSimulation } from "./logic.js";
import { describeSprings } from "./description.js";
import { METAL_BALL_IMAGE_URL } from "@bicpema/lib/components/metal-ball.js";
import { SPRING_IMAGE_URL } from "@bicpema/lib/components/spring.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });
  let isFirstDraw = true;
  let description = "";

  /** ばねとおもりの画像を読み込む。 */
  p.preload = () => {
    state.springImage = p.loadImage(SPRING_IMAGE_URL);
    state.ballImage = p.loadImage(METAL_BALL_IMAGE_URL);
  };

  let isSetupDone = false;

  /** キャンバスとDOM要素を生成し、グラフの配置と初期値の設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    elCreate(p);
    layoutGraphs(p);
    initValue(p);
    isSetupDone = true;
  };

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    drawSimulation(p);

    // 説明文は変化したときだけ反映する
    const nextDescription = describeSprings(
      state.spring1!,
      state.spring2!,
      state.clickedCount
    );
    if (nextDescription !== description) {
      description = nextDescription;
      p.describe(description);
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバス・画像・グラフの配置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    resizeImages(p);
    layoutGraphs(p);
  };
};

new p5(sketch);
