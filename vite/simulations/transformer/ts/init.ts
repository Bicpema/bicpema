import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import type p5 from "p5";
import { state } from "./state.js";
import { TURNS_MIN, TURNS_MAX, TURNS_STEP } from "./constants.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

/** フレームレート */
export const FPS = 60;

/**
 * UI要素のイベントリスナーを設定する関数。
 * 設定パネルの各ボタンにクリックイベントを登録する。
 * @param p - p5インスタンス。
 */
export function elCreate(p: p5) {
  // 一次コイル：巻数を増やす（上限あり）
  const coil1PlusBtn = document.getElementById("coil1PlusBtn");
  if (coil1PlusBtn) {
    coil1PlusBtn.addEventListener("click", () => {
      state.count1 = p.constrain(
        state.count1 + TURNS_STEP,
        state.minCount,
        state.maxCount
      );
    });
  }

  // 一次コイル：巻数を減らす（下限あり）
  const coil1MinusBtn = document.getElementById("coil1MinusBtn");
  if (coil1MinusBtn) {
    coil1MinusBtn.addEventListener("click", () => {
      state.count1 = p.constrain(
        state.count1 - TURNS_STEP,
        state.minCount,
        state.maxCount
      );
    });
  }

  // 二次コイル：巻数を増やす（上限あり）
  const coil2PlusBtn = document.getElementById("coil2PlusBtn");
  if (coil2PlusBtn) {
    coil2PlusBtn.addEventListener("click", () => {
      state.count2 = p.constrain(
        state.count2 + TURNS_STEP,
        state.minCount,
        state.maxCount
      );
    });
  }

  // 二次コイル：巻数を減らす（下限あり）
  const coil2MinusBtn = document.getElementById("coil2MinusBtn");
  if (coil2MinusBtn) {
    coil2MinusBtn.addEventListener("click", () => {
      state.count2 = p.constrain(
        state.count2 - TURNS_STEP,
        state.minCount,
        state.maxCount
      );
    });
  }

  const playPauseButton = document.getElementById("playPauseButton");
  if (!playPauseButton) return;

  const phaseSameRadio = document.getElementById(
    "phaseSame"
  ) as HTMLInputElement | null;
  const speedSlowRadio = document.getElementById(
    "speedSlow"
  ) as HTMLInputElement | null;

  bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生・一時停止を切り替え、ボタンの表示を更新する。 */
    onToggle: () => {
      state.isRunning = !state.isRunning;
      playPauseButton.innerHTML = state.isRunning
        ? iconLabelHtml("pause-fill", "一時停止")
        : iconLabelHtml("play-fill", "再開");
    },
    /** 状態を初期値に戻し、ラジオボタンとボタンの表示をリセットする。 */
    onReset: () => {
      state.isRunning = false;
      state.count1 = TURNS_MAX;
      state.count2 = TURNS_MIN;
      state.omega = 1;
      state.t = 0;
      state.phase = true;
      if (phaseSameRadio) phaseSameRadio.checked = true;
      if (speedSlowRadio) speedSlowRadio.checked = true;
      playPauseButton.innerHTML = iconLabelHtml("play-fill", "開始");
    }
  });

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
}

/**
 * シミュレーションの初期値を設定する関数。
 * p.setup() 内から呼び出す。
 */
export function initValue() {
  state.count1 = TURNS_MAX; // 一次コイル初期巻数インデックス（表示：20巻）
  state.count2 = TURNS_MIN; // 二次コイル初期巻数インデックス（表示：5巻）
  state.omega = 1; // 初期速度：ゆっくり
  state.t = 0; // タイムカウントリセット
  state.phase = true; // 初期位相：同位相
}
