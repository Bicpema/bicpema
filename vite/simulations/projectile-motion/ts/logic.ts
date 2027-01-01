// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { groundLevel, BALL_START_X, BALL_RADIUS_DIVISOR } from "./init.js";
import { Ball } from "./class.js";
import { readValidValue, normalizeValue } from "./input.js";
import {
  SPEED_RANGE,
  ANGLE_RANGE,
  WEIGHT_RANGE,
  HEIGHT_RANGE,
  DRAG_RANGE
} from "./constants.js";

/**
 * canvasサイズに依存するレイアウト値の再計算を行う
 * （リサイズ時にも呼ぶため、シミュレーションの状態は変更しない）。
 * @param p - p5インスタンス
 */
export function updateLayout(p: p5) {
  state.radi = p.width / BALL_RADIUS_DIVISOR;
  if (state.pg) {
    state.pg.resizeCanvas(p.width, p.height);
  } else {
    state.pg = p.createGraphics(p.width, p.height);
  }
  p.textSize(p.width / 100);
  p.textAlign(p.CENTER, p.CENTER);
}

/**
 * シミュレーションの状態と赤玉・青玉を初期値にリセットする
 * （初回セットアップ・リセットボタン押下時に呼ぶ）。
 * @param p - p5インスタンス
 */
export function resetSimulationState(p: p5) {
  updateLayout(p);
  state.clickedCount = false;
  state.resetCount = true;
  state.count = 0;
  state.b1 = new Ball(
    BALL_START_X,
    groundLevel(p) -
      state.radi -
      normalizeValue(state.heightButton1!, HEIGHT_RANGE),
    normalizeValue(state.speedButton1!, SPEED_RANGE),
    normalizeValue(state.angleButton1!, ANGLE_RANGE),
    normalizeValue(state.weightButton1!, WEIGHT_RANGE),
    groundLevel(p) -
      state.radi -
      normalizeValue(state.heightButton1!, HEIGHT_RANGE),
    normalizeValue(state.konstantButton1!, DRAG_RANGE),
    1
  );
  state.b2 = new Ball(
    BALL_START_X,
    groundLevel(p) -
      state.radi -
      normalizeValue(state.heightButton2!, HEIGHT_RANGE),
    normalizeValue(state.speedButton2!, SPEED_RANGE),
    normalizeValue(state.angleButton2!, ANGLE_RANGE),
    normalizeValue(state.weightButton2!, WEIGHT_RANGE),
    groundLevel(p) -
      state.radi -
      normalizeValue(state.heightButton2!, HEIGHT_RANGE),
    normalizeValue(state.konstantButton2!, DRAG_RANGE),
    2
  );
}

/**
 * 入力欄の範囲内の値だけを玉に反映する。
 * @param p - p5インスタンス
 * @param ball - 反映先の玉
 * @param speedInput - 初速度の入力欄
 * @param angleInput - 角度の入力欄
 * @param weightInput - 質量の入力欄
 * @param dragInput - 空気抵抗係数の入力欄
 * @param heightInput - 高さの入力欄
 */
function applyInputs(
  p: p5,
  ball: Ball,
  speedInput: p5.Element,
  angleInput: p5.Element,
  weightInput: p5.Element,
  dragInput: p5.Element,
  heightInput: p5.Element
) {
  const speed = readValidValue(speedInput, SPEED_RANGE);
  if (speed !== null) ball.speed = speed;
  const angle = readValidValue(angleInput, ANGLE_RANGE);
  if (angle !== null) ball.theta = angle;
  const weight = readValidValue(weightInput, WEIGHT_RANGE);
  if (weight !== null) ball.weight = weight;
  const drag = readValidValue(dragInput, DRAG_RANGE);
  if (drag !== null) ball.konstant = drag;
  const height = readValidValue(heightInput, HEIGHT_RANGE);
  if (height !== null) ball.posy0 = groundLevel(p) - state.radi - height;
}

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  if (state.clickedCount === true) {
    state.count += 10;
  } else if (state.resetCount === true) {
    // 入力欄の値をライブ反映するため毎フレーム読み直す必要があるが、
    // new Ball()での再生成、およびObject.assign()に渡すオブジェクトリテラルの生成も
    // GC負荷になるため、既存インスタンスのフィールドへ個別に代入する。
    applyInputs(
      p,
      state.b1!,
      state.speedButton1!,
      state.angleButton1!,
      state.weightButton1!,
      state.konstantButton1!,
      state.heightButton1!
    );
    applyInputs(
      p,
      state.b2!,
      state.speedButton2!,
      state.angleButton2!,
      state.weightButton2!,
      state.konstantButton2!,
      state.heightButton2!
    );
  }
  backGround(p);
  state.b1!._draw(p);
  state.b2!._draw(p);
}

/**
 * 背景・地面・グリッド・軌跡を描画する。
 * @param p - p5インスタンス
 */
function backGround(p: p5) {
  p.background(255);
  if (state.clickedCount === true) {
    state.pg!.fill(255, 0, 0);
    state.pg!.ellipse(state.b1!.posx, state.b1!.posy, 5, 5);
    state.pg!.fill(0, 0, 255);
    state.pg!.ellipse(state.b2!.posx, state.b2!.posy, 5, 5);
  }
  if (state.resetCount === true) {
    state.pg!.fill(255);
    state.pg!.rect(0, 0, p.width, p.height);
  }
  p.image(state.pg!, 0, 0);
  p.stroke(0, 100);
  for (let i = 0; i < groundLevel(p); i += 10) {
    if (i % 100 === 0) {
      p.strokeWeight(2);
    } else {
      p.strokeWeight(1);
    }
    p.line(
      BALL_START_X,
      groundLevel(p) - state.radi - i,
      p.width,
      groundLevel(p) - state.radi - i
    );
  }
  for (let i = 0; i < p.width; i += 10) {
    if (i % 100 === 0) {
      p.strokeWeight(2);
    } else {
      p.strokeWeight(1);
    }
    p.line(i + BALL_START_X, 0, i + BALL_START_X, groundLevel(p) - state.radi);
  }
  p.fill(100, 150);
  p.rect(0, p.height - p.height / 10, p.width, p.height / 10);
  p.fill(0);
  for (let i = 0; i < p.width - BALL_START_X; i += 100) {
    p.text(i, BALL_START_X + i, groundLevel(p) + 10);
  }
  for (let i = 0; i < groundLevel(p); i += 100) {
    p.text(i, 20, groundLevel(p) - i - state.radi);
  }
}
