import type p5 from "p5";
import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import {
  onHeightChange,
  onHeightInput,
  onDragCoefficientChange,
  onDragCoefficientInput,
  onReset,
  onPlayPause,
  onToggleGraph,
  clampHeight,
  clampDragCoefficient
} from "./element-function.js";
import { Ball } from "./ball.js";
import { BallGraph } from "./graph.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import { LABEL_TEXT_SIZE } from "./constants.js";
import { syncLoop } from "./loop.js";

export const FPS = 30;

/**
 * DOM要素を選択してstateに格納し、イベントリスナーを設定する
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.heightInput = p.select("#heightInput");
  state.heightInput.input(() => {
    onHeightInput();
    syncLoop(p);
  });
  state.heightInput.changed(() => {
    onHeightChange();
    syncLoop(p);
  });

  state.dragCoefficientInput = p.select("#dragCoefficientInput");
  state.dragCoefficientInput.input(() => {
    onDragCoefficientInput();
    syncLoop(p);
  });
  state.dragCoefficientInput.changed(() => {
    onDragCoefficientChange();
    syncLoop(p);
  });

  const { toggleButton, resetButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生・一時停止を切り替える。 */
    onToggle: () => {
      onPlayPause();
      syncLoop(p);
    },
    /** シミュレーションをリセットする。 */
    onReset: () => {
      onReset();
      syncLoop(p);
    }
  });
  state.playPauseButton = toggleButton;
  state.resetButton = resetButton;

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });

  // グラフトグルボタン
  const graphToggleParent = p
    .createDiv()
    .id("graphToggleParent")
    .parent(p.select("#p5Container")!)
    .class("absolute top-10 left-5 z-[1000]");

  state.graphToggleButton = p
    .createButton(iconLabelHtml("bar-chart-fill", "グラフを表示"))
    .id("graphToggleButton")
    .parent(graphToggleParent)
    .class("mt-2 btn-neutral btn-floating cursor-pointer");

  state.graphToggleButton.mousePressed(() => onToggleGraph());
}

/**
 * キャンバス設定とシミュレーションの初期値を設定する
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(LABEL_TEXT_SIZE);

  const initialHeight = clampHeight(parseFloat(state.heightInput.value()));
  const initialDragCoefficient = clampDragCoefficient(
    parseFloat(state.dragCoefficientInput.value())
  );
  state.ball = new Ball(initialHeight, initialDragCoefficient);
  state.graph = new BallGraph();
}
