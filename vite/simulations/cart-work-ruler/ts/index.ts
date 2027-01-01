// index.jsはメインのメソッドを呼び出すためのファイルです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue } from "./init.js";
import { drawSimulation } from "./logic.js";
import { state } from "./state.js";
import { BOOK_IMAGE_URL } from "@bicpema/lib/components/book.js";
import { REAL_TROLLEY_IMAGE_URL } from "@bicpema/lib/components/cart.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  let isSetupDone = false;

  /** キャンバスを生成し、DOM要素と初期値を設定する。 */
  p.setup = async () => {
    // 本・台車・地面の画像を読み込む
    [state.bookImage, state.cartImage, state.groundImage] = await Promise.all([
      loadImageSafely(p, BOOK_IMAGE_URL),
      loadImageSafely(p, REAL_TROLLEY_IMAGE_URL),
      loadImageSafely(p, GROUND_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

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
