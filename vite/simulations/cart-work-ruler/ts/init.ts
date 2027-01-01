import type p5 from "p5";
import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
// init.jsは初期処理専用のファイルです。

import { state } from "./state.js";

import { CART_START_X } from "./logic.js";
import { FPS } from "./constants.js";
import { onReset, onPlayPause } from "./element-function.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * 入力欄の値を読み取る。空欄や範囲外の値は入力欄のmin・maxの範囲へ補正する。
 * @param input - 入力欄
 * @param min - 下限
 * @param max - 上限
 * @returns 補正後の値
 */
function commitInput(input: p5.Element, min: number, max: number) {
  const number = parseFloat(String(input.value()));
  if (number >= min && number <= max) return number;
  const clamped = number > max ? max : min;
  input.value(clamped);
  return clamped;
}

/**
 * UI要素の生成とイベントリスナーの設定を担当する関数。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.massInput = p.select("#massInput");
  state.velocityInput = p.select("#velocityInput");
  state.forceInput = p.select("#forceInput");

  const { toggleButton, resetButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    onToggle: onPlayPause,
    /** リセットボタンが押されたときにパラメータと状態を初期化する。 */
    onReset: () => onReset(p)
  });
  state.playPauseButton = toggleButton;
  state.resetButton = resetButton;

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });

  // 情報パネルの DOM 要素参照
  state.infoMassEl = p.select("#info-mass");
  state.infoV0El = p.select("#info-v0");
  state.infoFEl = p.select("#info-F");
  state.infoKe0El = p.select("#info-ke0");
  state.infoDEl = p.select("#info-d");
  state.infoWEl = p.select("#info-W");
  state.statusCriticalEl = p.select("#status-critical");
  state.statusStoppedEl = p.select("#status-stopped");
  state.statusRunningEl = p.select("#status-running");
  state.statusKe0El = p.select("#status-ke0");
  state.statusKeEl = p.select("#status-ke");
}

/**
 * パラメータと状態を初期化する
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  p.frameRate(FPS);
  p.textAlign(p.CENTER, p.CENTER);
  // setup()の最初でロード済みのため呼び出し時点でnullになりえない
  p.textSize(16);

  // elCreate()で取得済みのため呼び出し時点でnullになりえない
  state.mass_kg = commitInput(state.massInput!, 0.1, 2);
  state.v0_ms = commitInput(state.velocityInput!, 0.5, 3);
  state.force_N = commitInput(state.forceInput!, 1, 50);

  state.approachX_px = CART_START_X;
  state.velocity_ms = state.v0_ms;
  state.penetration_m = 0;
  state.phase = "idle";
  state.isRunning = false;
  state.criticalExceeded = false;

  state.playPauseButton!.html(iconLabelHtml("play-fill", "開始"));
  state.playPauseButton!.removeAttribute("disabled");

  // 情報パネルの初期値を更新
  if (state.infoMassEl) state.infoMassEl.html(state.mass_kg.toFixed(1));
  if (state.infoV0El) state.infoV0El.html(state.v0_ms.toFixed(1));
  if (state.infoFEl) state.infoFEl.html(state.force_N.toFixed(0));
  const ke0 = 0.5 * state.mass_kg * state.v0_ms * state.v0_ms;
  if (state.infoKe0El) state.infoKe0El.html(ke0.toFixed(3));
  if (state.infoDEl) state.infoDEl.html(state.penetration_m.toFixed(3));
  if (state.infoWEl) {
    state.infoWEl.html((state.force_N * state.penetration_m).toFixed(3));
  }
}
