// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { settingInit, valueInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { onMousePressed } from "./element-function.js";
import {
  REFRACTIVE_INDEX_REMOTE_IMAGE_URL,
  ROTATION_ANGLE_REMOTE_IMAGE_URL
} from "@bicpema/lib/components/remote-control.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false
  });
  let isFirstDraw = true;

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = async () => {
    // 光源回転リモコンと屈折率操作リモコンの画像を読み込む
    [state.rotateRemocon, state.nRemocon] = await Promise.all([
      loadImageSafely(p, ROTATION_ANGLE_REMOTE_IMAGE_URL),
      loadImageSafely(p, REFRACTIVE_INDEX_REMOTE_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    settingInit(p);
    valueInit(p);
    isSetupDone = true;
  };

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    drawSimulation(p);
  };

  /** マウス押下時に、リモコンや表示モードタブの操作を処理する。 */
  p.mousePressed = () => {
    onMousePressed(p);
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
