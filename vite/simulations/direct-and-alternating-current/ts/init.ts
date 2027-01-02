// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import {
  onLoadChange,
  onPlayPause,
  onReset,
  onSliderInput,
  SLIDERS
} from "./element-function.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/** フレームレート */
const FPS = 60;

/**
 * DOM要素にイベントの処理を登録し、画面の入力値を状態に反映する。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  for (const slider of SLIDERS) {
    const input = p.select(`#${slider.id}Input`)!;
    /** スライダーの値を反映する。 */
    const apply = () => onSliderInput(slider, Number(input.value()));
    apply();
    input.input(() => {
      apply();
      syncLoop(p);
    });
  }

  for (const input of document.querySelectorAll<HTMLInputElement>(
    'input[name="load"]'
  )) {
    if (input.checked) onLoadChange(input.value);
    input.addEventListener("change", () => {
      onLoadChange(input.value);
      syncLoop(p);
    });
  }

  const electronInput = document.getElementById(
    "electronInput"
  ) as HTMLInputElement;
  state.showsElectrons = electronInput.checked;
  electronInput.addEventListener("change", () => {
    state.showsElectrons = electronInput.checked;
    syncLoop(p);
  });

  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生・一時停止を切り替える。 */
    onToggle: () => {
      onPlayPause();
      syncLoop(p);
    },
    /** 最初の状態に戻す。 */
    onReset: () => {
      onReset();
      syncLoop(p);
    }
  });
  state.playPauseButton = toggleButton;

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
}

/**
 * 描画の設定を行い、シミュレーションを最初の状態にする。
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
  onReset();
}
