// init.jsは初期処理専用のファイルです。

import type p5 from "p5";
import { FONT_FAMILIES } from "@bicpema/lib/tokens/design-tokens.js";
import {
  state,
  NAV_HEIGHT,
  MAX_PIXEL_DENSITY,
  CONTROL_PANEL_HEIGHT_DIVISOR,
  BUTTON_COLUMN_DIVISOR,
  DEFAULT_SLOPE_ANGLE,
  SLOPE_ANGLE_MIN,
  SLOPE_ANGLE_MAX,
  INPUT_STEP,
  DEFAULT_WEIGHT,
  WEIGHT_MIN,
  WEIGHT_MAX,
  DEFAULT_GRAVITY,
  GRAVITY_MIN,
  GRAVITY_MAX
} from "./state.js";
import { Material } from "./class.js";
import {
  onSlopeAngleInput,
  onSlopeAngleChange,
  onWeightInput,
  onWeightChange,
  onGravityInput,
  onGravityChange
} from "./element-function.js";
import { bindStartStopControls } from "@bicpema/lib/ui/play-controls.js";

/**
 * 操作パネルの高さを求める。
 * @param p - p5インスタンス
 */
export function controlPanelHeight(p: p5) {
  return p.windowHeight / CONTROL_PANEL_HEIGHT_DIVISOR;
}

/**
 * 操作パネルのボタン1列分の幅を求める。
 * @param p - p5インスタンス
 */
export function buttonColumnWidth(p: p5) {
  return p.windowWidth / BUTTON_COLUMN_DIVISOR;
}

/**
 * canvasの高さ（操作パネルの高さを差し引いた高さ）を求める。
 * @param p - p5インスタンス
 */
export function canvasHeight(p: p5) {
  return p.windowHeight - NAV_HEIGHT - controlPanelHeight(p);
}

/**
 * canvasを生成し、#p5Canvasに配置する。
 * @param p - p5インスタンス
 */
export function createCanvas(p: p5) {
  p.pixelDensity(Math.min(p.displayDensity(), MAX_PIXEL_DENSITY));
  const p5Canvas = document.getElementById("p5Canvas");
  const canvas = p.createCanvas(p.windowWidth, canvasHeight(p));
  if (p5Canvas) canvas.parent(p5Canvas);
  p.textFont(FONT_FAMILIES.body);
}

/**
 * canvasを現在のウィンドウサイズに合わせて再生成する。
 * @param p - p5インスタンス
 */
export function resizeCanvas(p: p5) {
  p.resizeCanvas(p.windowWidth, canvasHeight(p));
}

/**
 * DOM要素の生成を行う（初回セットアップ専用）。
 * sortButton1〜3はここでmousePressedを登録する。
 * @param p - p5インスタンス
 * @param handlers - 表示パターン切り替えボタンのイベントハンドラ
 *   - `sortButtonAction1`
 *   - `sortButtonAction2`
 *   - `sortButtonAction3`
 */
export function buttonCreation(
  p: p5,
  {
    sortButtonAction1,
    sortButtonAction2,
    sortButtonAction3
  }: {
    sortButtonAction1: () => void;
    sortButtonAction2: () => void;
    sortButtonAction3: () => void;
  }
) {
  state.backgroundDiv = p.createElement("div");
  state.startButton = p.createButton("開始").id("startButton");
  state.stopButton = p.createButton("一時停止").id("stopButton");
  state.resetButton = p.createButton("リセット").id("resetButton");
  state.slopeAngleButtonLabel = p.createElement("label", "坂の角度 (°)");
  state.slopeAngleButton = p.createInput(String(DEFAULT_SLOPE_ANGLE), "number");
  state.weightButtonLabel = p.createElement("label", "質量 (kg)");
  state.weightButton = p.createInput(String(DEFAULT_WEIGHT), "number");
  state.gravityButtonLabel = p.createElement("label", "重力加速度 (m/s²)");
  state.gravityButton = p.createInput(String(DEFAULT_GRAVITY), "number");
  state.slopeAngleButton.input(onSlopeAngleInput);
  state.slopeAngleButton.changed(onSlopeAngleChange);
  state.weightButton.input(onWeightInput);
  state.weightButton.changed(onWeightChange);
  state.gravityButton.input(onGravityInput);
  state.gravityButton.changed(onGravityChange);
  state.sortButton1 = p.createButton(String(1)).mousePressed(sortButtonAction1);
  state.sortButton2 = p.createButton(String(2)).mousePressed(sortButtonAction2);
  state.sortButton3 = p.createButton(String(3)).mousePressed(sortButtonAction3);
}

/**
 * 坂を滑る物体を生成する。
 * @param p - p5インスタンス
 */
export function materialSet(p: p5) {
  state.material = new Material(p, state.weight, 1);
}

/**
 * ボタンのイベント登録・表示状態の初期化を行う（初回セットアップ専用。
 * リサイズ時に再登録するとリスナーが重複するため呼ばない）。
 * @param p - p5インスタンス
 * @param handlers - 開始/一時停止/リセットボタンのイベントハンドラ
 *   - `onStartClick`
 *   - `onStopClick`
 *   - `resetButtonAction`
 */
export function buttonEvents(
  p: p5,
  {
    onStartClick,
    onStopClick,
    resetButtonAction
  }: {
    onStartClick: () => void;
    onStopClick: () => void;
    resetButtonAction: (p: p5) => void;
  }
) {
  const { startButton, stopButton, resetButton } = bindStartStopControls(p, {
    startSelector: "#startButton",
    stopSelector: "#stopButton",
    resetSelector: "#resetButton",
    onStart: onStartClick,
    onStop: onStopClick,
    /** リセットボタンの処理を実行する。 */
    onReset: () => resetButtonAction(p)
  });
  state.startButton = startButton;
  state.stopButton = stopButton.hide();
  state.resetButton = resetButton;
}

/**
 * canvasサイズに依存するボタンの配置を行う（リサイズ時にも呼ぶため、
 * イベント登録や表示状態は変更しない）。
 * @param p - p5インスタンス
 */
export function buttonSettings(p: p5) {
  const controlTop = NAV_HEIGHT + p.height;
  const controlHeight = controlPanelHeight(p);
  const buttonWidth = buttonColumnWidth(p);
  state
    .backgroundDiv!.size(p.width, controlHeight)
    .style("background-color", "white");
  state
    .startButton!.size(buttonWidth, controlHeight)
    .position(0, controlTop)
    .addClass("btn-outline-primary cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .stopButton!.size(buttonWidth, controlHeight)
    .position(0, controlTop)
    .addClass("btn-outline-primary cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .resetButton!.size(buttonWidth, controlHeight)
    .position(buttonWidth, controlTop)
    .addClass("btn-outline-neutral cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .slopeAngleButtonLabel!.size(buttonWidth, controlHeight)
    .position(2 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    );
  state
    .slopeAngleButton!.size(buttonWidth, controlHeight)
    .position(3 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .attribute("min", String(SLOPE_ANGLE_MIN))
    .attribute("max", String(SLOPE_ANGLE_MAX))
    .attribute("step", String(INPUT_STEP));
  state
    .weightButtonLabel!.size(buttonWidth, controlHeight)
    .position(4 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    );
  state
    .weightButton!.size(buttonWidth, controlHeight)
    .position(5 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .attribute("min", String(WEIGHT_MIN))
    .attribute("max", String(WEIGHT_MAX))
    .attribute("step", String(INPUT_STEP));
  state
    .gravityButtonLabel!.size(buttonWidth, controlHeight)
    .position(6 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    );
  state
    .gravityButton!.size(buttonWidth, controlHeight)
    .position(7 * buttonWidth, controlTop)
    .parent(state.backgroundDiv!)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .attribute("min", String(GRAVITY_MIN))
    .attribute("max", String(GRAVITY_MAX))
    .attribute("step", String(INPUT_STEP));
  state
    .sortButton1!.size(buttonWidth, controlHeight)
    .position(p.width - 3 * buttonWidth, NAV_HEIGHT)
    .addClass("btn-outline-neutral cursor-pointer p-0");
  state
    .sortButton2!.size(buttonWidth, controlHeight)
    .position(p.width - 2 * buttonWidth, NAV_HEIGHT)
    .addClass("btn-outline-neutral cursor-pointer p-0");
  state
    .sortButton3!.size(buttonWidth, controlHeight)
    .position(p.width - buttonWidth, NAV_HEIGHT)
    .addClass("btn-outline-neutral cursor-pointer p-0");
}

/**
 * canvasサイズに依存するレイアウト値の再計算を行う（リサイズ時にも呼ぶため、
 * シミュレーションの状態は変更しない）。
 * @param p - p5インスタンス
 */
export function updateLayout(p: p5) {
  state.slopeWidth = (2 * p.width) / 3;
  state.groundHeight = (9 * p.height) / 10;
  state.materialWidth = p.width / 12;
  state.materialHeight = p.height / 8;
  state.referencePoint = (p.width - state.slopeWidth) / 2;
  state.minimumUnit = p.width / 100;
  p.textSize(2 * state.minimumUnit);
  p.textAlign(p.CENTER);
  p.strokeWeight(5);
}

/**
 * シミュレーションの初期設定を行う。
 * @param p - p5インスタンス
 */
export function initSettings(p: p5) {
  state.count = 0;
  updateLayout(p);
  state.clickedCount = false;
  state.resetCount = true;
}
