// init.js は初期処理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { onWeightChange, onReset } from "./element-function.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindResetControl } from "@bicpema/lib/ui/play-controls.js";

const FPS = 30;

/**
 * DOM 要素の取得とイベントリスナーの登録、基本設定を行う。
 * @param p - p5 インスタンス
 */
export function elCreate(p: p5) {
  state.weightInput = p.select("#weightInput");
  state.weightDisplay = p.select("#weightDisplay");

  state.weightInput?.input(() => onWeightChange());
  bindResetControl(p, { resetSelector: "#resetButton", onReset });

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });

  p.frameRate(FPS);
}

/**
 * シミュレーションの初期値を設定する。
 * @param p - p5 インスタンス
 */
export function initValue(p: p5) {}
