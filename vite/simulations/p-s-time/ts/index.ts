// index.ts はメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { onFontsLoaded } from "@bicpema/lib/utils/font.js";
import { CANVAS_VIRTUAL_WIDTH } from "./constants.js";
import { updatePlayButton } from "./element-function.js";
import { elementSelectInit, refresh, settingInit } from "./init.js";
import { drawSimulation } from "./logic.js";
import { advanceTime, syncLoop } from "./loop.js";
import { HIT_RADIUS, toPosition } from "./section.js";
import { state } from "./state.js";
import { dragStation, endDrag, findStation, startDrag } from "./station.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();
  let isFirstDraw = true;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    canvasController.createCanvas(p);
    settingInit(p);
    elementSelectInit(p);
    // 停止中はフォントの読み込みが終わっても描き直されないため、明示的に描き直す
    onFontsLoaded(() => syncLoop(p));
    syncLoop(p);
  };

  /** 時刻を進めて、断面と波形を描画する。 */
  p.draw = () => {
    advanceTime(p.deltaTime / 1000);
    p.background(255);
    p.scale(p.width / CANVAS_VIRTUAL_WIDTH);
    drawSimulation(p);
    // 最後まで再生したら描画ループを止める
    if (!state.isPlaying) p.noLoop();

    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }
  };

  /** マウスの位置を、断面図の中の位置 (km) に変換する。 */
  const getMousePosition = () => {
    const scale = p.width / CANVAS_VIRTUAL_WIDTH;
    return toPosition(p.mouseX / scale, p.mouseY / scale);
  };

  /**
   * 押した位置に観測点があれば、選択してドラッグを始める。
   * @param event - マウスのイベント
   */
  p.mousePressed = (event?: MouseEvent) => {
    // 設定パネルやグラフの上で押した場合は、下にある観測点を動かさない
    const target = event?.target;
    if (!(target instanceof HTMLElement) || target.tagName !== "CANVAS") return;
    if (target.id === "graphCanvas") return;
    if (startDrag(getMousePosition(), HIT_RADIUS)) syncLoop(p);
  };

  /** ドラッグ中の観測点を、マウスの位置に動かす。 */
  p.mouseDragged = () => {
    if (!dragStation(getMousePosition())) return;
    updatePlayButton();
    refresh(p);
  };

  /** ドラッグを終える。 */
  p.mouseReleased = () => {
    endDrag();
  };

  /** 観測点の上では、カーソルを手の形にする。 */
  p.mouseMoved = () => {
    const isOnStation = findStation(getMousePosition(), HIT_RADIUS) !== null;
    p.cursor(isOnStation ? p.HAND : p.ARROW);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスの大きさを再設定する。 */
  p.windowResized = () => {
    canvasController.resizeCanvas(p);
    syncLoop(p);
  };
};

new p5(sketch);
