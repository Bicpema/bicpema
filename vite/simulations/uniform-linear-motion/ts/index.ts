import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/bicpema-loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/bicpema-canvas-controller.js";
import { elCreate, elSetting, imgInit, initValue } from "./init.js";
import { drawScale, graphDraw } from "./logic.js";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  FRAME_RATE,
  ROAD_AREA_HEIGHT,
  ROAD_HEIGHT,
  TICK_LABEL_FONT_SIZE
} from "./constants.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  /** 黄色と赤色の車の画像を読み込む。 */
  p.preload = () => {
    state.YELLOW_CAR_IMG = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FyCar.png?alt=media&token=fa3ee043-5471-41d7-bb7f-93ac1eca46f1"
    );
    state.RED_CAR_IMAGE = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2Fcommon%2FrCar.png?alt=media&token=7caf11af-6f62-4437-89b8-d5787c7accb8"
    );
  };

  /** キャンバスを生成し、DOM要素・画像・初期値・描画設定を行う。 */
  p.setup = () => {
    canvasController.fullScreen(p);
    elCreate(p);
    elSetting(p);
    imgInit();
    initValue(p);
    p.textSize(TICK_LABEL_FONT_SIZE);
    p.textAlign(p.CENTER);
    p.frameRate(FRAME_RATE);
    state.graphData = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、道路と目盛りを描画し、車の位置を更新して描画したうえでグラフを描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / CANVAS_WIDTH);
    p.background(0);

    p.fill(30);
    p.noStroke();
    p.rect(0, CANVAS_HEIGHT / 2 - ROAD_AREA_HEIGHT, CANVAS_WIDTH, ROAD_HEIGHT);
    p.rect(0, CANVAS_HEIGHT - ROAD_AREA_HEIGHT, CANVAS_WIDTH, ROAD_HEIGHT);

    const SCALE_CHECK_BOX = p.select("#scaleCheckBox");
    if (SCALE_CHECK_BOX && SCALE_CHECK_BOX.checked()) {
      drawScale(p, 0, CANVAS_HEIGHT / 2, CANVAS_WIDTH, ROAD_AREA_HEIGHT);
      drawScale(p, 0, CANVAS_HEIGHT, CANVAS_WIDTH, ROAD_AREA_HEIGHT);
    }

    const { RED_CAR, YELLOW_CAR } = state;
    if (RED_CAR && YELLOW_CAR) {
      if (state.isPlaying) {
        RED_CAR.update();
        YELLOW_CAR.update();
      }
      RED_CAR.drawTrajectory(p);
      YELLOW_CAR.drawTrajectory(p);
      RED_CAR.drawCar(p);
      YELLOW_CAR.drawCar(p);
    }

    graphDraw(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの配置を再設定し、初期値を設定し直す。 */
  p.windowResized = () => {
    canvasController.resizeScreen(p);
    elSetting(p);
    initValue(p);
  };
};

new p5(sketch);
