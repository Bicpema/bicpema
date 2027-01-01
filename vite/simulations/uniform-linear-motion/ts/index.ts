import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, elSetting, imgInit, initValue } from "./init.js";
import { drawScale } from "./logic.js";
import { updateGraph } from "./graph.js";
import {
  CANVAS_WIDTH,
  CANVAS_HEIGHT,
  FRAME_RATE,
  ROAD_AREA_HEIGHT,
  ROAD_HEIGHT,
  TICK_LABEL_FONT_SIZE
} from "./constants.js";
import {
  RED_MODEL_CAR_IMAGE_URL,
  YELLOW_MODEL_CAR_IMAGE_URL
} from "@bicpema/lib/components/car.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  // キャンバスの大きさは、elSettingで配置した#p5Canvasに合わせる
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false,
    panelSelector: "#p5Canvas"
  });

  let isSetupDone = false;

  /** キャンバスを生成し、DOM要素・画像・初期値・描画設定を行う。 */
  p.setup = async () => {
    // 黄色と赤色の車の画像を読み込む
    [state.YELLOW_CAR_IMG, state.RED_CAR_IMAGE] = await Promise.all([
      loadImageSafely(p, YELLOW_MODEL_CAR_IMAGE_URL),
      loadImageSafely(p, RED_MODEL_CAR_IMAGE_URL)
    ]);
    elSetting(p);
    canvasController.createCanvas(p);
    elCreate(p);
    imgInit();
    initValue(p);
    p.textSize(TICK_LABEL_FONT_SIZE);
    p.textAlign(p.CENTER);
    p.frameRate(FRAME_RATE);
    state.graphData = true;
    isSetupDone = true;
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

    const scaleCheckBox = p.select("#scaleCheckBox")?.elt as
      HTMLInputElement | undefined;
    if (scaleCheckBox?.checked) {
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

    updateGraph();
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの配置を再設定し、初期値を設定し直す。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    elSetting(p);
    canvasController.resizeCanvas(p);
    initValue(p);
  };
};

new p5(sketch);
