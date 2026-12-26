// index.tsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import { settingInit, valueInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { METAL_BALL_IMAGE_URL } from "@bicpema/lib/components/metal-ball.js";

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

  /** おもりの画像と振り子の長さデータCSVを読み込む。 */
  p.preload = () => {
    state.weightImage = p.loadImage(METAL_BALL_IMAGE_URL);
    // p5.jsの型定義上、loadTable()の戻り値は`object`型となっているため、
    // 実際の戻り値であるp5.Tableへ明示的にキャストする。
    state.pendulumData = p.loadTable(PENDULUM_DATA_URL, "header") as p5.Table;
  };

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    valueInit(p);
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
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
