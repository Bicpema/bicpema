// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import { FPS } from "./constants.js";
import {
  onPlayPause,
  onReset,
  onSliderInput,
  onViewChange,
  SLIDERS
} from "./element-function.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/**
 * 描画の設定を行う。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
}

/**
 * DOM要素にイベントの処理を登録し、画面の入力値を状態に反映する。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5) {
  for (const slider of SLIDERS) {
    const input = p.select(`#${slider.key}Input`)!;
    /** スライダーの値を反映する。 */
    const apply = () => onSliderInput(slider, Number(input.value()));
    apply();
    input.input(() => {
      apply();
      syncLoop(p);
    });
  }

  for (const input of document.querySelectorAll<HTMLInputElement>(
    'input[name="view"]'
  )) {
    if (input.checked) onViewChange(input.value);
    input.addEventListener("change", () => {
      onViewChange(input.value);
      syncLoop(p);
    });
  }

  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生・一時停止を切り替える。 */
    onToggle: () => {
      onPlayPause();
      syncLoop(p);
    },
    /** 波が出る前の状態に戻す。 */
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
