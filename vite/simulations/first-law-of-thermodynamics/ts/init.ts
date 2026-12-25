// init.js は初期処理専用のファイルです。

import { state } from "./state.js";
import { Molecule } from "./class.js";
import { onResetButtonClick, onQRadioChange } from "./element-function.js";
import { initModal } from "@bicpema/lib/bicpema-modal-controller.js";
import { bindResetControl } from "@bicpema/lib/bicpema-controls-controller.js";
import { setCheckedRadioByValue } from "@bicpema/lib/bicpema-dom.js";
import {
  PISTON_INIT_X,
  CYL_LEFT,
  MOLECULE_MARGIN,
  MOLECULE_X_MIN,
  MOLECULE_Y_MIN,
  MOLECULE_Y_MAX
} from "./constants.js";

/**
 * 値の初期化を行う。
 * @param p - p5 インスタンス
 */
export function initValue(p: p5) {
  state.pistonX = PISTON_INIT_X;
  state.pistonX_target = PISTON_INIT_X;
  state.gasWidth = PISTON_INIT_X - CYL_LEFT;
  state.T = state.T0;
  state.step = 0;
  state.Q = 0;
  state.W = 0;
  state.dU = 0;

  state.molecules = [];
  for (let i = 0; i < state.N; i++) {
    state.molecules.push(
      new Molecule(
        p,
        p.random(MOLECULE_X_MIN, PISTON_INIT_X - MOLECULE_MARGIN),
        p.random(MOLECULE_Y_MIN, MOLECULE_Y_MAX),
        p.random(-1, 1),
        p.random(-1, 1)
      )
    );
  }

  setCheckedRadioByValue("qValue", "0");
}

/**
 * DOM 要素のイベントリスナーを設定する。
 * @param p - p5 インスタンス
 */
export function elCreate(p: p5) {
  bindResetControl(p, {
    resetSelector: "#resetButton",
    onReset: onResetButtonClick
  });

  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .modal-close"
  });

  document.querySelectorAll('input[name="qValue"]').forEach((r) => {
    r.addEventListener("change", () => onQRadioChange());
  });
}
