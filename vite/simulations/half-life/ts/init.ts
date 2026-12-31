import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";
import { state } from "./state.js";
import { initAtoms } from "./logic.js";
import {
  FRAME_RATE,
  MAX_YEARS_MULTIPLIER,
  TIME_STEPS_PER_HALF_LIFE,
  MIN_GRID_SIDE,
  MAX_GRID_SIDE
} from "./constants.js";

/**
 * p5のフレームレートなど基本設定を行う。
 * @param p - p5インスタンス。
 */
export function settingInit(p: p5) {
  p.frameRate(FRAME_RATE);
}

/**
 * HTML要素の参照を取得し、state に保持する。
 * @param p - p5インスタンス。
 */
export function elementSelectInit(p: p5) {
  state.atomPlusBtn = document.getElementById("atomPlusBtn");
  state.atomMinusBtn = document.getElementById("atomMinusBtn");
  state.materialRadios = document.querySelectorAll<HTMLInputElement>(
    'input[name="material"]'
  );
  initModal({
    openSelectors: "#settingsButton",
    modalSelector: "#simulationSettingModal",
    closeSelectors: "#simulationSettingModal .js-modal-close"
  });
}

/**
 * HTML要素の位置と大きさをキャンバス座標に合わせて動的に調整する。
 * @param p - p5インスタンス。
 */
export function elementPositionInit(p: p5) {
  const canvasEl = document.querySelector("#p5Canvas > canvas");
  if (!canvasEl) return;

  const rect = canvasEl.getBoundingClientRect();
  const margin = 12;

  // 左下: 開始/一時停止 + リセット ボタン
  const toggleWrapper = document.getElementById("toggleBtnWrapper");
  if (toggleWrapper) {
    toggleWrapper.style.position = "fixed";
    toggleWrapper.style.left = `${rect.left + margin}px`;
    toggleWrapper.style.bottom = `${window.innerHeight - rect.bottom + margin}px`;
    toggleWrapper.style.top = "auto";
    toggleWrapper.style.right = "auto";
    toggleWrapper.style.zIndex = "100";
  }

  // 右上: 設定ボタン
  const settingsBtnWrapper = document.getElementById("settingsBtnWrapper");
  if (settingsBtnWrapper) {
    settingsBtnWrapper.style.position = "fixed";
    settingsBtnWrapper.style.right = `${window.innerWidth - rect.right + margin}px`;
    settingsBtnWrapper.style.top = `${rect.top + margin}px`;
    settingsBtnWrapper.style.left = "auto";
    settingsBtnWrapper.style.bottom = "auto";
    settingsBtnWrapper.style.zIndex = "100";
  }
}

/**
 * 初期値設定とイベントリスナーの登録を行う。
 * @param p - p5インスタンス。
 */
export function valueInit(p: p5) {
  initAtoms();

  const { toggleButton, resetButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** シミュレーションの実行・一時停止を切り替え、ボタンの表示を更新する。 */
    onToggle: () => {
      state.isRunning = !state.isRunning;
      state.toggleBtn.html(
        state.isRunning
          ? iconLabelHtml("pause-fill", "一時停止")
          : iconLabelHtml("play-fill", "開始")
      );
    },
    /** シミュレーションを一時停止して経過時間と原子を初期化し、ボタンを開始表示に戻す。 */
    onReset: () => {
      state.isRunning = false;
      state.currentTime = 0;
      initAtoms();
      state.toggleBtn.html(iconLabelHtml("play-fill", "開始"));
    }
  });
  state.toggleBtn = toggleButton;
  state.resetBtn = resetButton;

  if (state.atomPlusBtn) {
    state.atomPlusBtn.addEventListener("click", () => {
      state.n = p.constrain(state.n + 1, MIN_GRID_SIDE, MAX_GRID_SIDE);
      state.N0 = state.n * state.n;
      state.currentTime = 0;
      initAtoms();
    });
  }

  if (state.atomMinusBtn) {
    state.atomMinusBtn.addEventListener("click", () => {
      state.n = p.constrain(state.n - 1, MIN_GRID_SIDE, MAX_GRID_SIDE);
      state.N0 = state.n * state.n;
      state.currentTime = 0;
      initAtoms();
    });
  }

  if (state.materialRadios) {
    state.materialRadios.forEach((radio) => {
      radio.addEventListener("change", () => {
        state.halfLife = parseFloat(radio.value);
        state.maxYears = state.halfLife * MAX_YEARS_MULTIPLIER;
        state.T = state.halfLife / TIME_STEPS_PER_HALF_LIFE;
        state.currentTime = 0;
        initAtoms();
      });
    });
  }
}
