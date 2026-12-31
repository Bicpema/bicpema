import type p5 from "p5";
import { state } from "./state.js";
import {
  onHeightChange,
  onHeightInput,
  onVelocityChange,
  onVelocityInput,
  onReset,
  onPlayPause
} from "./element-function.js";
import { Ball } from "./ball.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

export const FPS = 30;

/**
 * DOM要素を選択してstateに格納し、イベントリスナーを設定する
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.heightInput = p.select("#heightInput");
  state.velocityInput = p.select("#velocityInput");
  state.heightInput!.input(() => onHeightInput());
  state.heightInput!.changed(() => onHeightChange());
  state.velocityInput!.input(() => onVelocityInput());
  state.velocityInput!.changed(() => onVelocityChange());

  const { toggleButton, resetButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生・一時停止を切り替える。 */
    onToggle: () => onPlayPause(),
    /** シミュレーションをリセットする。 */
    onReset: () => onReset()
  });
  state.playPauseButton = toggleButton;
  state.resetButton = resetButton;

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
}

/**
 * キャンバス設定とシミュレーションの初期値を設定する
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(16);

  const initialHeight = parseFloat(String(state.heightInput!.value()));
  const initialVelocity = parseFloat(String(state.velocityInput!.value()));
  state.ball = new Ball(initialHeight, initialVelocity);
}
