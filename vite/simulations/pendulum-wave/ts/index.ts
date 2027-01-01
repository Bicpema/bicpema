// index.tsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { settingInit, valueInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { METAL_BALL_IMAGE_URL } from "@bicpema/lib/components/metal-ball.js";
import { loadImageSafely, loadCsvTable } from "../../../utils/load-assets.js";

/** 振り子の長さデータCSVのURL */
const PENDULUM_DATA_URL =
  "https://dl.dropboxusercontent.com/s/a4mwnazwmgqmn87/pendulumData.csv";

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
    // おもりの画像と振り子の長さデータCSVを読み込む
    [state.weightImage, state.pendulumData] = await Promise.all([
      loadImageSafely(p, METAL_BALL_IMAGE_URL),
      loadCsvTable(p, PENDULUM_DATA_URL, "header")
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

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
