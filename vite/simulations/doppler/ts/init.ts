// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import {
  startButtonFunction,
  stopButtonFunction,
  resetButtonAction,
  onSpeedInput,
  onSpeedChange
} from "./element-function.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindStartStopControls } from "@bicpema/lib/ui/play-controls.js";
import { FPS, H, ORIGIN_X } from "./constants.js";
import { syncLoop } from "./loop.js";

/**
 * 初期設定を行う。
 * @param p - p5 インスタンス。
 */
export function settingInit(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(16);
}

/**
 * HTML ボタンのイベントリスナーを登録する。
 * @param p - p5 インスタンス。
 */
export function elCreate(p: p5) {
  bindStartStopControls(p, {
    startSelector: "#startButton",
    stopSelector: "#stopButton",
    resetSelector: "#resetButton",
    /** 再生を始める。 */
    onStart: () => {
      startButtonFunction();
      syncLoop(p);
    },
    /** 再生を止める。 */
    onStop: () => {
      stopButtonFunction();
      syncLoop(p);
    },
    /** シミュレーションを初期状態に戻す。 */
    onReset: () => {
      resetButtonAction();
      syncLoop(p);
    }
  });
  initModal({
    openSelectors: "#settingsButton",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
  const speedInput = p.select("#speedInput")!;
  speedInput.input(() => {
    onSpeedInput(speedInput);
    syncLoop(p);
  });
  speedInput.changed(() => {
    onSpeedChange(speedInput);
    syncLoop(p);
  });
}

/**
 * 値の初期化を行う。
 * @param p - p5 インスタンス。
 */
export function initValue(p: p5) {
  state.posx = ORIGIN_X;
  state.posy = H / 2;
  state.count = 0;
  state.sounds = [];
  state.clickedCount = false;
}
