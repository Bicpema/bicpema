// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import { FPS, INPUT_RANGES, STATION_NAMES } from "./constants.js";
import {
  onNumberChange,
  onNumberInput,
  onPlayPause,
  onReset,
  onToggleGraph,
  updateGraphButton
} from "./element-function.js";
import { PsTimeGraph } from "./graph.js";
import { syncLoop } from "./loop.js";
import { state } from "./state.js";

/**
 * シミュレーションそのものの設定を行う。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  p.frameRate(FPS);
}

/**
 * 数値の入力欄に、値を反映する処理を登録する。
 * @param p - p5インスタンス
 * @param selector - 入力欄のセレクター
 * @param range - 入力できる値の範囲
 * @param apply - 値を反映する処理
 */
function bindNumberInput(
  p: p5,
  selector: string,
  range: { min: number; max: number },
  apply: (value: number) => void
) {
  const input: any = p.select(selector);
  input.input(() => {
    onNumberInput(input, range, apply);
    refresh(p);
  });
  input.changed(() => {
    onNumberChange(input, range, apply);
    refresh(p);
  });
  // 再読み込みでブラウザが入力欄の値を復元した場合も、表示と状態を一致させる
  onNumberChange(input, range, apply);
}

/**
 * 設定値の変更を、グラフと画面に反映する。
 * @param p - p5インスタンス
 */
function refresh(p: p5) {
  state.graph?.update();
  syncLoop(p);
}

/**
 * DOM要素にイベントを登録する。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5) {
  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生と一時停止を切り替える。 */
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

  for (const [index, name] of STATION_NAMES.entries()) {
    bindNumberInput(
      p,
      `#distance${name}Input`,
      INPUT_RANGES.distance,
      (value) => {
        state.distances[index] = value;
      }
    );
  }
  bindNumberInput(p, "#pSpeedInput", INPUT_RANGES.pSpeed, (value) => {
    state.pSpeed = value;
  });
  bindNumberInput(p, "#sSpeedInput", INPUT_RANGES.sSpeed, (value) => {
    state.sSpeed = value;
  });

  const playbackRateSelect: any = p.select("#playbackRateSelect");
  /** 選択した再生速度を反映する。 */
  const applyPlaybackRate = () => {
    state.playbackRate = parseFloat(playbackRateSelect.value());
  };
  playbackRateSelect.changed(applyPlaybackRate);
  applyPlaybackRate();

  state.graph = new PsTimeGraph();
  state.graphToggleButton = p.select("#graphToggleButton");
  updateGraphButton();
  state.graphToggleButton.mouseClicked(() => onToggleGraph());

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
}
