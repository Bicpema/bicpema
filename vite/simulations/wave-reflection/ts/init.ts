import type p5 from "p5";
import { iconLabelHtml } from "@bicpema/lib/ui/button-icon.js";
import { state } from "./state.js";
import { syncLoop } from "./loop.js";
import { bindToggleControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * 波長・振幅・波数・角振動数・波の速さを設定する。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5) {
  const wavelength = 200;
  state.A = wavelength / 4;
  state.k = p.TWO_PI / wavelength;
  state.omega = p.TWO_PI / 120;
  state.v = state.omega / state.k;
}

/**
 * 開始／一時停止ボタンとリセットボタンにイベントを登録する。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5) {
  const { toggleButton } = bindToggleControls(p, {
    toggleSelector: "#playPauseButton",
    resetSelector: "#resetButton",
    /** 再生状態を切り替える。 */
    onToggle: () => {
      toggleMove(toggleButton?.elt);
      syncLoop(p);
    },
    /** シミュレーションをリセットする。 */
    onReset: () => {
      resetSim(toggleButton?.elt);
      syncLoop(p);
    }
  });
}

/**
 * 反射壁の位置をキャンバス中央に設定し、自由端／固定端の切り替えボタンにイベントを登録する。
 * @param p - p5インスタンス
 */
export function elementPositionInit(p: p5) {
  state.reflectX = p.width / 2;

  const modeBtn = document.getElementById("modeBtn");
  if (modeBtn) {
    /** 自由端／固定端を切り替える。 */
    // oxlint-disable-next-line unicorn/prefer-add-event-listener -- 呼び出しのたびに再実行されるため、代入で単一ハンドラのみを保つ
    modeBtn.onclick = () => {
      toggleMode(modeBtn);
      syncLoop(p);
    };
  }
}

/**
 * 時間・波の先端位置・再生状態を初期化する。
 * @param p - p5インスタンス
 */
export function valueInit(p: p5) {
  state.t = 0;
  state.front = 0;
  state.running = false;
}

/**
 * 再生状態を切り替え、開始／一時停止ボタンの表示を更新する。
 * @param moveBtn - 開始／一時停止ボタンの要素
 */
function toggleMove(moveBtn: HTMLElement | null | undefined) {
  state.running = !state.running;
  if (!moveBtn) return;
  if (!state.running) {
    moveBtn.innerHTML = iconLabelHtml("play-fill", "開始");
  } else {
    moveBtn.innerHTML = iconLabelHtml("pause-fill", "一時停止");
  }
}

/**
 * 反射の条件を自由端と固定端で切り替え、切り替えボタンの表示を更新する。
 * @param modeBtn - 自由端／固定端の切り替えボタンの要素
 */
function toggleMode(modeBtn: HTMLElement) {
  state.mode = state.mode === "free" ? "fixed" : "free";
  if (state.mode === "free") {
    modeBtn.textContent = "自由端";
  } else {
    modeBtn.textContent = "固定端";
  }
}

/**
 * 時間・波の先端位置・再生状態をリセットし、開始／一時停止ボタンを開始表示に戻す。
 * @param moveBtn - 開始／一時停止ボタンの要素
 */
function resetSim(moveBtn: HTMLElement | null | undefined) {
  state.t = 0;
  state.front = 0;
  state.running = false;
  if (!moveBtn) return;
  moveBtn.innerHTML = iconLabelHtml("play-fill", "開始");
}
