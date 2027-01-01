import type p5 from "p5";
import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import { WAVE_ORIGIN_X } from "./constants.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * 波長から波数を設定する。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  state.k = p.TWO_PI / state.lambda;
}

/**
 * 開始／一時停止ボタンとリセットボタンにイベントを登録する。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5) {
  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 波の再生・一時停止を切り替え、ボタンの表示と色を更新する。 */
    onToggle: () => {
      const moveBtn = toggleButton?.elt;
      state.running = !state.running;
      if (!moveBtn) return;
      if (!state.running) {
        moveBtn.innerHTML = iconLabelHtml("play-fill", "開始");
      } else {
        moveBtn.innerHTML = iconLabelHtml("pause-fill", "一時停止");
      }
    },
    /** 時刻を0に戻して一時停止し、ボタンを開始表示に戻す。 */
    onReset: () => {
      const moveBtn = toggleButton?.elt;
      state.t = 0;
      state.running = false;
      if (!moveBtn) return;
      moveBtn.innerHTML = iconLabelHtml("play-fill", "開始");
    }
  });
}

/**
 * DOM要素の位置を初期化する（再配置が必要な要素はないため処理は行わない）。
 * @param p - p5インスタンス
 */
export function elementPositionInit(p: p5) {
  // リサイズに追従して再配置が必要な要素はない（ボタン等の初期化はelementSelectInitで実施済み）
}

/**
 * 媒質の粒子の初期位置と、注目する粒子のインデックスを初期化する。
 * @param p - p5インスタンス
 */
export function valueInit(p: p5) {
  state.xStart = WAVE_ORIGIN_X;
  state.particles = [];
  for (let i = 0; i < state.N; i++) {
    const x0 = p.map(i, 0, state.N - 1, state.xStart, p.width - WAVE_ORIGIN_X);
    state.particles.push({ x0 });
  }
  state.focusIndex = p.floor(state.N / 2);
}
