// init.jsは初期処理専用のファイルです。

import { state } from "./state.js";
import { createRays } from "./class.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import { FPS } from "./constants.js";
import { computeCameraDistance } from "./physics.js";
import {
  waveRepresentationFunction,
  cellophaneCountSliderFunction,
  rButtonFunction,
  gButtonFunction,
  bButtonFunction,
  onPlayPause
} from "./element-function.js";

/**
 * DOM要素の参照を取得し、イベントを設定する。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.waveRepresentationButton = p.select("#waveRepresentationButton");
  state.cellophaneCountSlider = p.select("#cellophaneCountSlider");
  state.cellophaneCountValue = p.select("#cellophaneCountValue");
  state.rButton = p.select("#rButton");
  state.gButton = p.select("#gButton");
  state.bButton = p.select("#bButton");
  state.incidentColor = p.select("#incidentColor");
  state.transmittedColor = p.select("#transmittedColor");

  state.waveRepresentationButton!.mousePressed(() =>
    waveRepresentationFunction()
  );
  state.cellophaneCountSlider!.input(() => cellophaneCountSliderFunction());
  state.rButton!.mousePressed(() => rButtonFunction());
  state.gButton!.mousePressed(() => gButtonFunction());
  state.bButton!.mousePressed(() => bButtonFunction());

  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    onToggle: onPlayPause,
    /** リセット時の処理（何もしない）。 */
    onReset: () => {}
  });
  state.playPauseButton = toggleButton;
}

/**
 * 設定モーダルの開閉を初期化する。
 */
export function uiInit() {
  initModal({
    openSelectors: ".js-settings-modal-open",
    modalSelector: "#simulationSettingModal",
    closeSelectors: ".js-modal-close"
  });
}

/**
 * カメラ位置・フレームレート・光線の初期値を設定する。
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  createRays();
  const isPortrait = p.windowHeight > p.windowWidth;
  const distance = computeCameraDistance(p.width, isPortrait);
  p.camera(distance, 0, 0, 0, 0, 0, 0, 1, 0);
  p.frameRate(FPS);
}
