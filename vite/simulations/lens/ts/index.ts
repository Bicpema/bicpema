// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import "../../../css/tailwind.css";
import {
  CONCAVE_LENS_IMAGE_URL,
  CONVEX_LENS_IMAGE_URL
} from "@bicpema/lib/components/lens.js";
import {
  CANDLE_IMAGE_URL,
  LED_IMAGE_URL,
  LETTER_F_IMAGE_URL
} from "@bicpema/lib/components/lens-object.js";
import { OBSERVER_HEAD_IMAGE_URL } from "@bicpema/lib/components/observer-head.js";
import { state } from "./state.js";
import { buttonCreation, buttonSettings } from "./element-function.js";
import { initSettings } from "./init.js";
import { gridDraw, lensDraw, baseDraw, focusDraw } from "./bench.js";
import { opticalPathDisplay } from "./optical-path.js";
import { objectAndVirtualImageDisplay } from "./virtual-image.js";
import { screenDisplay } from "./screen.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });

  let isSetupDone = false;

  /** キャンバスを生成し、ボタンの作成と初期設定を行う。 */
  p.setup = async () => {
    // 頭部・凸レンズ・凹レンズ・ろうそく・F字・LEDの画像を読み込む
    [
      state.headImg,
      state.convexLensImg,
      state.concaveLensImg,
      state.candleImg,
      state.fImg,
      state.ledImg
    ] = await Promise.all([
      loadImageSafely(p, OBSERVER_HEAD_IMAGE_URL),
      loadImageSafely(p, CONVEX_LENS_IMAGE_URL),
      loadImageSafely(p, CONCAVE_LENS_IMAGE_URL),
      loadImageSafely(p, CANDLE_IMAGE_URL),
      loadImageSafely(p, LETTER_F_IMAGE_URL),
      loadImageSafely(p, LED_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    buttonCreation(p);
    initSettings(p);
    buttonSettings(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、方眼・レンズ・光軸を描画し、選択中の物体に応じて光路・像・スクリーン・焦点を描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    gridDraw(p);
    lensDraw(p);
    baseDraw(p);
    if (state.objectSelect.value() === "F") {
      opticalPathDisplay(p, state.fImg!);
      objectAndVirtualImageDisplay(p, state.fImg!);
      screenDisplay(p, state.fImg!);
      focusDraw(p, state.fImg!);
    } else if (state.objectSelect.value() === "LED") {
      opticalPathDisplay(p, state.ledImg!);
      objectAndVirtualImageDisplay(p, state.ledImg!);
      screenDisplay(p, state.ledImg!);
      focusDraw(p, state.ledImg!);
    } else if (state.objectSelect.value() === "ろうそく") {
      opticalPathDisplay(p, state.candleImg!);
      objectAndVirtualImageDisplay(p, state.candleImg!);
      screenDisplay(p, state.candleImg!);
      focusDraw(p, state.candleImg!);
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとボタンの配置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    initSettings(p);
    buttonSettings(p);
  };
};

new p5(sketch);
