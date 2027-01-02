// init.ts は初期処理専用のファイルです。

import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { bindResetControl } from "@bicpema/lib/ui/play-controls.js";
import {
  FPS,
  LINE_COLOR,
  MAX_MAGNETS,
  NORTH_COLOR,
  SOUTH_COLOR
} from "./constants.js";
import {
  addMagnet,
  flipMagnet,
  removeMagnet,
  resetAll,
  selectedMagnet,
  setAngle,
  setFieldLinesVisible,
  setStrength
} from "./element-function.js";
import { state } from "./state.js";

/**
 * 要素をidで取得する。
 * @param id - 要素のid
 * @returns 要素
 */
function getElement<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`要素が見つかりません: ${id}`);
  return element as T;
}

/** 選択中の棒磁石と本数に合わせて、ボタンと設定パネルの表示を更新する。 */
export function syncControls(): void {
  const { angle, strength } = selectedMagnet();
  getElement<HTMLInputElement>("angleInput").value = String(angle);
  getElement("angleDisplay").textContent = String(angle);
  getElement<HTMLInputElement>("strengthInput").value = String(strength);
  getElement("strengthDisplay").textContent = String(strength);
  getElement<HTMLInputElement>("showFieldLinesCheckBox").checked =
    state.showFieldLines;
  getElement<HTMLButtonElement>("addMagnetButton").disabled =
    state.magnets.length >= MAX_MAGNETS;
  getElement<HTMLButtonElement>("removeMagnetButton").disabled =
    state.magnets.length <= 1;
}

/**
 * シミュレーションそのものの設定を行います。
 * @param p - p5インスタンス
 */
export function settingInit(p: p5): void {
  p.frameRate(FPS);
  const [nr, ng, nb] = NORTH_COLOR;
  const [sr, sg, sb] = SOUTH_COLOR;
  const [lr, lg, lb] = LINE_COLOR;
  state.colors = {
    north: p.color(nr, ng, nb),
    south: p.color(sr, sg, sb),
    line: p.color(lr, lg, lb)
  };
}

/**
 * ボタンと設定パネルにイベントを登録します。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5): void {
  /**
   * 操作の後に表示を更新する処理を登録する。
   * @param id - 要素のid
   * @param type - イベント名
   * @param operate - 操作
   */
  const listen = (id: string, type: string, operate: () => void) => {
    getElement(id).addEventListener(type, () => {
      operate();
      syncControls();
    });
  };
  const angleInput = getElement<HTMLInputElement>("angleInput");
  const strengthInput = getElement<HTMLInputElement>("strengthInput");
  const checkBox = getElement<HTMLInputElement>("showFieldLinesCheckBox");

  listen("addMagnetButton", "click", addMagnet);
  listen("removeMagnetButton", "click", removeMagnet);
  listen("flipMagnetButton", "click", flipMagnet);
  listen("angleInput", "input", () => setAngle(parseFloat(angleInput.value)));
  listen("strengthInput", "input", () =>
    setStrength(parseFloat(strengthInput.value))
  );
  listen("showFieldLinesCheckBox", "change", () =>
    setFieldLinesVisible(checkBox.checked)
  );
  bindResetControl(p, {
    resetSelector: "#resetButton",
    /** 初期状態に戻し、表示を更新する。 */
    onReset: () => {
      resetAll();
      syncControls();
    }
  });
  initModal({
    openSelectors: "#toggleModal",
    modalSelector: "#settingsModal",
    closeSelectors: "#settingsModal .js-modal-close"
  });
  syncControls();
}
