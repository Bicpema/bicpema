// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import {
  onPlayPause,
  onReset,
  onSettingsInput,
  SLIDERS
} from "./element-function.js";
import { layoutIvGraph } from "./graph.js";
import { computeLayout } from "./layout.js";
import { prepareProjection } from "./logic.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/** フレームレート */
export const FPS = 60;

/**
 * ボタンと入力欄に処理を登録する。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5): void {
  const inputs = [
    ...document.querySelectorAll('input[name="circuitType"]'),
    ...SLIDERS.map(({ name }) => document.getElementById(`${name}Input`)!)
  ];
  for (const input of inputs) {
    input.addEventListener("input", () => {
      onSettingsInput();
      syncLoop(p);
    });
  }

  bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 開始・一時停止・再開を切り替える。 */
    onToggle: () => {
      onPlayPause();
      syncLoop(p);
    },
    /** 初期状態に戻す。 */
    onReset: () => {
      onReset();
      syncLoop(p);
    }
  });

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
}

/**
 * canvasの大きさに合わせて、画面の配置を決める。
 * @param p - p5インスタンス
 */
export function elementPositionInit(p: p5): void {
  state.layout = computeLayout(p.width, p.height);
  layoutIvGraph(p);
  prepareProjection(p);
}
