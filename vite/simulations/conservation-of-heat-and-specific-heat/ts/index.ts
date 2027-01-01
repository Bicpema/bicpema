import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import {
  settingInit,
  elementSelectInit,
  elementPositionInit,
  valueInit
} from "./init.js";
import { drawSimulation } from "./logic.js";
import { layoutTemperatureGraph } from "./graph.js";
import { CALORIMETER_IMAGE_URL } from "@bicpema/lib/components/calorimeter.js";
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
    // 攪拌容器の画像を読み込む
    state.boxImg = await loadImageSafely(p, CALORIMETER_IMAGE_URL);
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    elementPositionInit(p);
    valueInit(p);
    layoutTemperatureGraph(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、1600×800の仮想領域を画面中央に収まるよう拡大縮小して描画する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.background(255);
    const s = Math.min(p.width / 1600, p.height / 800);
    const offsetX = (p.width - 1600 * s) / 2;
    const offsetY = (p.height - 800 * s) / 2;
    p.push();
    p.translate(offsetX, offsetY);
    p.scale(s);
    drawSimulation(p);
    p.pop();
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの位置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    elementPositionInit(p);
    layoutTemperatureGraph(p);
  };
};

new p5(sketch);
