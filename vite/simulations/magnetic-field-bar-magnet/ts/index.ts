// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { MIN_HIT_RADIUS_PX, V_W } from "./constants.js";
import {
  endDrag,
  findTarget,
  moveDrag,
  startDrag
} from "./element-function.js";
import { elementSelectInit, settingInit, syncControls } from "./init.js";
import { drawSimulation } from "./logic.js";
import { state } from "./state.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();
  let isFirstDraw = true;

  /**
   * ポインターの位置を仮想座標で返す。
   * @returns 仮想座標
   */
  const pointer = () => ({
    x: (p.mouseX / p.width) * V_W,
    y: (p.mouseY / p.width) * V_W
  });

  /**
   * つかめる範囲の最小の半径を、仮想座標の長さで返す。
   * @returns 半径
   */
  const minHitRadius = () => (MIN_HIT_RADIUS_PX / p.width) * V_W;

  /**
   * イベントの発生元がキャンバスかを判定する。ボタンや設定パネルの操作でドラッグを始めないようにする。
   * @param event - ブラウザのイベント
   * @returns キャンバス上のイベントなら true
   */
  const isOnCanvas = (event?: Event) =>
    event?.target === (p as unknown as { canvas: HTMLCanvasElement }).canvas;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    onFontsLoaded(() => {
      state.dirty = true;
    });
  };

  /** 変更があった場合だけ描画する。 */
  p.draw = () => {
    drawSimulation(p);
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
  };

  /**
   * 押した位置にある棒磁石、回転ハンドル、方位磁針のドラッグを始める。
   * @param event - ブラウザのイベント
   */
  p.mousePressed = (event?: Event) => {
    if (!isOnCanvas(event)) return;
    startDrag(pointer(), minHitRadius());
    syncControls();
  };

  /** ドラッグしている対象を動かす。 */
  p.mouseDragged = () => {
    if (!state.drag) return;
    moveDrag(pointer());
    syncControls();
  };

  /** ドラッグを終える。 */
  p.mouseReleased = () => {
    endDrag();
  };

  /** つかめる対象の上で、カーソルの形を変える。 */
  p.mouseMoved = () => {
    p.cursor(findTarget(pointer(), minHitRadius()) ? p.HAND : p.ARROW);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスを再設定し、再描画を要求する。 */
  p.windowResized = () => {
    // resizeCanvas()はその場で描き直すため、先に再描画を要求する
    state.dirty = true;
    canvasController.resizeCanvas(p);
    state.dirty = true;
  };
};

new p5(sketch);
