import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
// index.js - メインのメソッドを呼び出すためのファイルです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import {
  FPS,
  settingInit,
  elementSelectInit,
  elementPositionInit,
  valueInit
} from "./init.js";
import {
  V_W,
  drawSlope,
  drawCartOnSlope,
  drawRecordingTape,
  drawInfoPanel
} from "./function.js";
import { SIMPLE_TROLLEY_IMAGE_URL } from "@bicpema/lib/components/cart.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = async () => {
    // 台車・地面の画像を読み込む
    [state.cartImage, state.groundImage] = await Promise.all([
      loadImageSafely(p, SIMPLE_TROLLEY_IMAGE_URL),
      loadImageSafely(p, GROUND_IMAGE_URL)
    ]);
    settingInit(p, canvasController);
    elementSelectInit(p);
    elementPositionInit(p);
    valueInit();
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、台車の運動と記録テープの打点を更新し、斜面・台車・記録テープ・情報パネルを描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / V_W);
    p.background(255);

    if (state.isPlaying) {
      // valueInit()で生成済みのためnullになりえない
      state.cart!.update(1 / FPS);

      while (
        (state.tapeMarks.length + 1) * state.recInterval <=
        state.cart!.time
      ) {
        const t = (state.tapeMarks.length + 1) * state.recInterval;
        const s = 0.5 * state.cart!.accel * t * t;
        if (s > state.cart!.slopeLengthM) break;
        state.tapeMarks.push(s);
      }

      if (state.cart!.isAtBottom) {
        state.isPlaying = false;
        state.playPauseButton!.html(iconLabelHtml("play-fill", "開始"));
      }
    }

    drawSlope(p, state.slopeDeg);
    drawCartOnSlope(p, state.cart!, state.slopeDeg);
    drawRecordingTape(p, state.tapeMarks, state.recInterval);
    drawInfoPanel(p, state.cart!);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの位置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
  };
};

new p5(sketch);
