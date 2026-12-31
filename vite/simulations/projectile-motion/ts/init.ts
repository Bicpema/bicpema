// init.jsは初期処理専用のファイルです。

import type p5 from "p5";
import { FONT_FAMILIES } from "@bicpema/lib/tokens/design-tokens.js";
import { state } from "./state.js";
import { GRAVITY_ACCELERATION } from "@bicpema/lib/physics/constants.js";
import { normalizeValue, type InputRange } from "./input.js";
import {
  SPEED_RANGE,
  ANGLE_RANGE,
  WEIGHT_RANGE,
  HEIGHT_RANGE,
  DRAG_RANGE
} from "./constants.js";
import { syncLoop } from "./loop.js";

/** ヘッダーの高さ[px] */
export const NAV_HEIGHT = 60;
/**
 * pixelDensityの上限値。高DPI環境での過大な描画負荷を避けるために設定する。
 * 詳細はdocs/docs/simulation/index.mdの「パフォーマンス方針」を参照。
 */
export const MAX_PIXEL_DENSITY = 2;
/** usableHeightのうち、canvasに使う割合 */
export const CANVAS_HEIGHT_RATIO = 7 / 10;
/** usableHeightのうち、操作パネルに使う割合 */
export const CONTROL_PANEL_HEIGHT_RATIO = 3 / 10;
/** 操作パネルを何等分してボタンを配置するか */
export const BUTTON_COLUMN_DIVISOR = 8;
/** 操作パネル内の1行の高さ = usableHeight / この値 */
export const CONTROL_ROW_DIVISOR = 10;
/** 速度の初期値[m/s] */
export const DEFAULT_SPEED = 75;
/** 赤玉の角度初期値[°] */
export const DEFAULT_ANGLE_1 = 30;
/** 青玉の角度初期値[°] */
export const DEFAULT_ANGLE_2 = 60;
/** 質量の初期値[kg] */
export const DEFAULT_WEIGHT = 10;
/** 地面のy座標 = height * この値 */
export const GROUND_LEVEL_RATIO = 9 / 10;
/** ボールの半径 = width / この値 */
export const BALL_RADIUS_DIVISOR = 50;
/** ボールの発射位置のx座標 */
export const BALL_START_X = 50;
/** 重力加速度[m/s^2] */
export const GRAVITY = GRAVITY_ACCELERATION;
export const SPEED_INPUT_STEP = 0.1;
export const FPS = 60;

/**
 * 地面のy座標を計算する。
 * @param p - p5インスタンス
 */
export function groundLevel(p: p5) {
  return p.height * GROUND_LEVEL_RATIO;
}

/**
 * canvasの高さを計算する（setup・windowResized共通）。
 * @param p - p5インスタンス
 */
export function updateUsableHeight(p: p5) {
  state.usableHeight = p.windowHeight - NAV_HEIGHT;
}

/**
 * フルスクリーンのcanvasを生成する（初回セットアップ専用）。
 * @param p - p5インスタンス
 */
export function createCanvas(p: p5) {
  p.pixelDensity(Math.min(p.displayDensity(), MAX_PIXEL_DENSITY));
  updateUsableHeight(p);
  const p5Canvas = p.select("#p5Canvas");
  const canvas = p.createCanvas(
    p.windowWidth,
    state.usableHeight * CANVAS_HEIGHT_RATIO
  );
  canvas.parent(p5Canvas!);
  p.textFont(FONT_FAMILIES.body);
}

/**
 * 操作パネルの仮想DOM要素を生成する（初回セットアップ専用）。
 * @param p - p5インスタンス
 */
export function elementSelectInit(p: p5) {
  state.backgroundDiv = p.createElement("div").parent(p.select("#p5Canvas")!);
  state.startButton = p.createButton("開始").id("startButton");
  state.stopButton = p.createButton("一時停止").id("stopButton");
  state.resetButton = p.createButton("リセット").id("resetButton");
  state.ballExpla1 = p.createElement("label", "赤玉");
  state.ballExpla2 = p.createElement("label", "青玉");
  state.speedExpla = p.createElement("label", "速度 (m/s)");
  state.speedButton1 = p.createInput(String(DEFAULT_SPEED), "number");
  state.speedButton1.id("speedInput1");
  state.speedButton2 = p.createInput(String(DEFAULT_SPEED), "number");
  state.speedButton2.id("speedInput2");
  state.angleExpla = p.createElement("label", "角度 (°)");
  state.angleButton1 = p.createInput(String(DEFAULT_ANGLE_1), "number");
  state.angleButton1.id("angleInput1");
  state.angleButton2 = p.createInput(String(DEFAULT_ANGLE_2), "number");
  state.angleButton2.id("angleInput2");
  state.weightExpla = p.createElement("label", "質量 (kg)");
  state.weightButton1 = p.createInput(String(DEFAULT_WEIGHT), "number");
  state.weightButton1.id("weightInput1");
  state.weightButton2 = p.createInput(String(DEFAULT_WEIGHT), "number");
  state.weightButton2.id("weightInput2");
  state.heightExpla = p.createElement("label", "高さ (m)");
  state.heightButton1 = p.createInput(String(0), "number");
  state.heightButton1.id("heightInput1");
  state.heightButton2 = p.createInput(String(0), "number");
  state.heightButton2.id("heightInput2");
  state.konstantExpla = p.createElement("label", "空気抵抗係数");
  state.konstantButton1 = p.createInput(String(0), "number");
  state.konstantButton1.id("dragInput1");
  state.konstantButton2 = p.createInput(String(0), "number");
  state.konstantButton2.id("dragInput2");

  setInputRange(p, state.speedButton1, SPEED_RANGE);
  setInputRange(p, state.speedButton2, SPEED_RANGE);
  setInputRange(p, state.angleButton1, ANGLE_RANGE);
  setInputRange(p, state.angleButton2, ANGLE_RANGE);
  setInputRange(p, state.weightButton1, WEIGHT_RANGE);
  setInputRange(p, state.weightButton2, WEIGHT_RANGE);
  setInputRange(p, state.heightButton1, HEIGHT_RANGE);
  setInputRange(p, state.heightButton2, HEIGHT_RANGE);
  setInputRange(p, state.konstantButton1, DRAG_RANGE);
  setInputRange(p, state.konstantButton2, DRAG_RANGE);
}

/**
 * 入力欄に許容範囲を設定し、確定時に範囲内へ補正する。入力と確定のたびに描き直す。
 * @param p - p5インスタンス
 * @param input - 入力欄
 * @param range - 許容範囲
 */
function setInputRange(p: p5, input: p5.Element, range: InputRange) {
  input.attribute("min", String(range.min));
  input.attribute("max", String(range.max));
  input.input(() => syncLoop(p));
  input.changed(() => {
    normalizeValue(input, range);
    syncLoop(p);
  });
}

/**
 * canvasサイズに依存する操作パネルの配置を行う
 * （リサイズ時にも呼ぶため、イベント登録や表示状態は変更しない）。
 * @param p - p5インスタンス
 */
export function elementPositionInit(p: p5) {
  state
    .backgroundDiv!.size(
      p.width,
      state.usableHeight * CONTROL_PANEL_HEIGHT_RATIO
    )
    .style("background-color", "white");
  state
    .startButton!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight * CONTROL_PANEL_HEIGHT_RATIO
    )
    .position(0, p.height)
    .addClass("btn-outline-primary cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .stopButton!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight * CONTROL_PANEL_HEIGHT_RATIO
    )
    .position(0, p.height)
    .addClass("btn-outline-primary cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .resetButton!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight * CONTROL_PANEL_HEIGHT_RATIO
    )
    .position(p.windowWidth / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass("btn-outline-neutral cursor-pointer p-0")
    .parent(state.backgroundDiv!);
  state
    .ballExpla1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (2 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .ballExpla2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (2 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .speedExpla!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position((3 * p.windowWidth) / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .speedButton1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (3 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .attribute("step", String(SPEED_INPUT_STEP))
    .parent(state.backgroundDiv!);
  state
    .speedButton2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (3 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .angleExpla!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position((4 * p.windowWidth) / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .angleButton1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (4 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .angleButton2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (4 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .weightExpla!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position((5 * p.windowWidth) / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .weightButton1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (5 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .weightButton2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (5 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .heightExpla!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position((6 * p.windowWidth) / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .heightButton1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (6 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .heightButton2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (6 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .konstantExpla!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position((7 * p.windowWidth) / BUTTON_COLUMN_DIVISOR, p.height)
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .konstantButton1!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (7 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
  state
    .konstantButton2!.size(
      p.windowWidth / BUTTON_COLUMN_DIVISOR,
      state.usableHeight / CONTROL_ROW_DIVISOR
    )
    .position(
      (7 * p.windowWidth) / BUTTON_COLUMN_DIVISOR,
      p.height + (2 * state.usableHeight) / CONTROL_ROW_DIVISOR
    )
    .addClass(
      "rounded-bicpema-sm border border-bicpema-border-input bg-bicpema-surface-hover text-bicpema-on-surface"
    )
    .parent(state.backgroundDiv!);
}
