// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { state } from "./state.js";
import {
  FPS,
  VELOCITY_COLOR,
  FORCE_COLOR,
  PENETRATION_COLOR
} from "./constants.js";
import { drawGround } from "@bicpema/lib/components/ground.js";
import { drawCart } from "@bicpema/lib/components/cart.js";
import { drawBook } from "@bicpema/lib/components/book.js";

// ============================================================
// レイアウト定数（仮想座標系: 1000×562）
// ============================================================

/** 仮想キャンバスの幅 */
export const V_W = 1000;
/** 仮想キャンバスの高さ */
const V_H = 562;
/** 物理座標→ピクセル変換スケール（1m = 400px） */
export const PM = 400;

// 地面
/** 地面のy座標 */
const GROUND_Y = 490;

// 本
/** 本の左端x座標 */
const BOOK_LEFT_X = 730;
/** 本の右端x座標 */
const BOOK_RIGHT_X = 820;
/** 本の上端y座標 */
const BOOK_TOP_Y = 315;
/** 本の幅 */
const BOOK_W = BOOK_RIGHT_X - BOOK_LEFT_X;
/** 本の高さ */
const BOOK_H = GROUND_Y - BOOK_TOP_Y;

// 定規
/** 定規の厚さ */
const RULER_THICK = 18;
/** 定規の初期左端x座標（本の外側） */
const RULER_INIT_LEFT = 510;
/** 定規の初期長さ（本の外側部分） */
export const RULER_INIT_LENGTH = BOOK_LEFT_X - RULER_INIT_LEFT;
/** 定規の中心y座標 */
const RULER_CENTER_Y = 413;

// 台車
/** 台車ボディの幅 */
const CART_W = 155;
/** 台車ボディの高さ */
const CART_H = 70;
/** 車輪の半径 */
const WHEEL_R = 22;
/** 台車ボディの底辺y座標 */
const CART_BODY_BOTTOM = GROUND_Y - WHEEL_R * 2;
/** 台車ボディの上辺y座標 */
const CART_BODY_TOP = CART_BODY_BOTTOM - CART_H;
/** 台車の初期左端x座標 */
export const CART_START_X = 30;
/** 接触時の台車左端x座標 */
const CART_CONTACT_X = RULER_INIT_LEFT - CART_W;

// ============================================================
// 描画関数
// ============================================================

/**
 * 地面を描画する
 * @param p - p5インスタンス
 */
function drawGroundArea(p: p5) {
  // setup()の最初でロード済みのため呼び出し時点でnullになりえない
  drawGround(p, state.groundImage!, 0, GROUND_Y, V_W, V_H - GROUND_Y);
}

/**
 * 台車を描画する
 * @param p - p5インスタンス
 * @param cartLeftX - 台車の左端x座標（仮想座標）
 */
function drawTrolley(p: p5, cartLeftX: number) {
  // setup()の最初でロード済みのため呼び出し時点でnullになりえない
  drawCart(
    p,
    state.cartImage!,
    cartLeftX,
    GROUND_Y - CART_H + 3,
    CART_W,
    CART_H
  );
}

/**
 * 定規を描画する
 * @param p - p5インスタンス
 * @param leftX - 定規の左端x座標（仮想座標）
 */
function drawRuler(p: p5, leftX: number) {
  if (leftX >= BOOK_LEFT_X) return;

  const topY = RULER_CENTER_Y - RULER_THICK / 2 + 30;
  const visibleLen = BOOK_LEFT_X - leftX;

  // 定規ボディ
  p.fill(218, 202, 158);
  p.stroke(158, 143, 103);
  p.strokeWeight(1);
  p.rect(leftX, topY, visibleLen, RULER_THICK, 2);

  // 目盛り
  p.stroke(120, 110, 75);
  p.strokeWeight(1);
  const startMark = Math.ceil(leftX / 10) * 10;
  for (let x = startMark; x < BOOK_LEFT_X; x += 10) {
    let markH;
    if (x % 50 === 0) {
      markH = RULER_THICK * 0.75;
    } else if (x % 20 === 0) {
      markH = RULER_THICK * 0.5;
    } else {
      markH = RULER_THICK * 0.3;
    }
    p.line(x, topY, x, topY + markH);
  }

  // ラベル
  p.fill(70);
  p.noStroke();
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(15);
  p.text("定規", leftX + visibleLen / 2, RULER_CENTER_Y);
}

/**
 * 本を描画する
 * @param p - p5インスタンス
 */
function drawCartBook(p: p5) {
  if (state.bookImage && state.bookImage.width > 0) {
    drawBook(p, state.bookImage, BOOK_LEFT_X, BOOK_TOP_Y, BOOK_W, BOOK_H);
  } else {
    p.fill(165, 115, 55);
    p.stroke(115, 78, 30);
    p.strokeWeight(2);
    p.rect(BOOK_LEFT_X, BOOK_TOP_Y, BOOK_W, BOOK_H, 3);

    p.fill(245, 225, 185);
    p.noStroke();
    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(20);
    p.text("本", BOOK_LEFT_X + BOOK_W / 2, (BOOK_TOP_Y + GROUND_Y) / 2);
  }
}

/** 速度の矢印の色（初回描画時に生成して使い回す） */
let velocityColor: p5.Color | null = null;

/**
 * 速度の矢印を描画する
 * @param p - p5インスタンス
 * @param cartLeftX - 台車の左端x座標
 * @param v - 現在の速度 (m/s)
 */
function drawVelocityArrow(p: p5, cartLeftX: number, v: number) {
  if (v <= 0.005) return;

  const arrowCenterX = cartLeftX + CART_W / 2;
  const arrowY = CART_BODY_TOP - 20;
  const arrowLen = p.min(v * 38, 130);
  const ax1 = arrowCenterX - arrowLen / 2;
  const ax2 = arrowCenterX + arrowLen / 2;

  velocityColor ??= p.color(...VELOCITY_COLOR);
  drawArrow(p, ax1, arrowY, ax2, arrowY, velocityColor, {
    weight: 3,
    headSize: 13,
    headWidthDivisor: 13 / 7
  });

  p.noStroke();
  p.textAlign(p.CENTER, p.BOTTOM);
  p.textSize(14);
  p.fill(...VELOCITY_COLOR);
  p.text("v = " + v.toFixed(2) + " m/s", arrowCenterX, arrowY - 4);
}

/** 抵抗力の矢印の色（初回描画時に生成して使い回す） */
let forceColor: p5.Color | null = null;

/**
 * 抵抗力の矢印を描画する（接触中のみ）
 * @param p - p5インスタンス
 * @param cartLeftX - 台車の左端x座標
 */
function drawForceArrow(p: p5, cartLeftX: number) {
  const arrowY = CART_BODY_TOP + CART_H / 2;
  const arrowEndX = cartLeftX + 8;
  const arrowStartX = arrowEndX + 80;

  forceColor ??= p.color(...FORCE_COLOR);
  drawArrow(p, arrowStartX, arrowY, arrowEndX, arrowY, forceColor, {
    weight: 3,
    headSize: 13,
    headWidthDivisor: 13 / 7
  });

  // 共通の矢印は描画状態を戻すため、直後のテキスト描画に必要な状態を明示する
  p.noStroke();
  p.textAlign(p.LEFT, p.BOTTOM);
  p.textSize(14);
  p.fill(...FORCE_COLOR);
  p.text("F = " + state.force_N.toFixed(0) + " N", arrowStartX + 6, arrowY - 4);
}

/**
 * めり込み距離のディメンションラインを描画する
 * @param p - p5インスタンス
 * @param d - めり込み距離 (m)
 */
function drawPenetrationLine(p: p5, d: number) {
  if (d < 0.001) return;

  const dPx = d * PM;
  const lineY = CART_BODY_TOP - 45;
  const x1 = RULER_INIT_LEFT;
  const x2 = RULER_INIT_LEFT + dPx;

  p.stroke(...PENETRATION_COLOR);
  p.strokeWeight(2);
  p.line(x1, lineY, x2, lineY);
  p.line(x1, lineY - 7, x1, lineY + 7);
  p.line(x2, lineY - 7, x2, lineY + 7);

  p.fill(...PENETRATION_COLOR);
  p.noStroke();
  p.textAlign(p.CENTER, p.BOTTOM);
  p.textSize(13);
  p.text("めり込み距離 d = " + d.toFixed(3) + " m", (x1 + x2) / 2, lineY - 5);
}

/**
 * 情報パネル（HTML）を更新する
 */
function updateInfoPanelDOM() {
  const work = state.force_N * state.penetration_m;
  const ke = 0.5 * state.mass_kg * state.velocity_ms * state.velocity_ms;
  const ke0 = 0.5 * state.mass_kg * state.v0_ms * state.v0_ms;

  if (state.infoMassEl) state.infoMassEl.html(state.mass_kg.toFixed(1));
  if (state.infoV0El) state.infoV0El.html(state.v0_ms.toFixed(1));
  if (state.infoFEl) state.infoFEl.html(state.force_N.toFixed(0));

  if (state.infoKe0El) state.infoKe0El.html(ke0.toFixed(3));
  if (state.infoDEl) state.infoDEl.html(state.penetration_m.toFixed(3));
  if (state.infoWEl) state.infoWEl.html(work.toFixed(3));

  const isStopped = state.phase === "stopped";
  const showCritical = isStopped && state.criticalExceeded;
  const showStopped = isStopped && !state.criticalExceeded;
  const showRunning = !isStopped;

  setStatusVisible(state.statusCriticalEl, showCritical);
  setStatusVisible(state.statusStoppedEl, showStopped);
  setStatusVisible(state.statusRunningEl, showRunning);

  if (state.statusKe0El) state.statusKe0El.html(ke0.toFixed(3));
  if (state.statusKeEl) state.statusKeEl.html(ke.toFixed(3));
}

/**
 * 情報パネルの状態別メッセージの表示・非表示を切り替える。
 * @param el - p5.Element
 * @param visible -
 */
function setStatusVisible(el: p5.Element | null, visible: boolean) {
  if (!el) return;
  if (visible) {
    el.removeClass("hidden");
  } else {
    el.addClass("hidden");
  }
}

/**
 * 物理状態を1フレーム分更新する。
 * @param p - p5インスタンス
 * @param dt - タイムステップ (s)
 */
export function update(p: p5 | undefined, dt: number) {
  if (state.phase === "approach") {
    state.approachX_px += state.v0_ms * PM * dt;
    if (state.approachX_px + CART_W >= RULER_INIT_LEFT) {
      state.approachX_px = CART_CONTACT_X;
      state.phase = "contact";
    }
  } else if (state.phase === "contact") {
    const decel = state.force_N / state.mass_kg;
    const dv = decel * dt;

    if (state.velocity_ms <= dv) {
      const tRem = state.velocity_ms / decel;
      state.penetration_m += 0.5 * state.velocity_ms * tRem;
      state.velocity_ms = 0;
      state.phase = "stopped";
      state.isRunning = false;
      state.playPauseButton!.html("終了");
      state.playPauseButton!.attribute("disabled", "");
      state.criticalExceeded = false;
    } else {
      const vNew = state.velocity_ms - dv;
      state.penetration_m += 0.5 * (state.velocity_ms + vNew) * dt;
      state.velocity_ms = vNew;
    }

    const maxPen = RULER_INIT_LENGTH / PM;
    if (state.penetration_m > maxPen) {
      state.penetration_m = maxPen;
      state.velocity_ms = 0;
      state.phase = "stopped";
      state.isRunning = false;
      state.playPauseButton!.html("終了");
      state.playPauseButton!.attribute("disabled", "");
      state.criticalExceeded = true;
    }
  }
}

/**
 * 1フレーム分の描画を行う。
 * @param p - p5インスタンス
 */
function drawScene(p: p5) {
  let cartLeftX: number;
  if (state.phase === "idle") {
    cartLeftX = CART_START_X;
  } else if (state.phase === "approach") {
    cartLeftX = state.approachX_px;
  } else {
    cartLeftX = CART_CONTACT_X + state.penetration_m * PM;
  }

  const rulerLeftX = RULER_INIT_LEFT + state.penetration_m * PM;

  drawGroundArea(p);
  drawCartBook(p);
  drawRuler(p, rulerLeftX);
  drawTrolley(p, cartLeftX);

  if (state.phase === "approach" || state.phase === "contact") {
    drawVelocityArrow(p, cartLeftX, state.velocity_ms);
  }

  if (state.phase === "contact") {
    drawForceArrow(p, cartLeftX);
  }

  if (state.phase === "contact" || state.phase === "stopped") {
    drawPenetrationLine(p, state.penetration_m);
  }

  updateInfoPanelDOM();
}

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.scale(p.width / V_W);
  p.background(252);

  if (state.isRunning) {
    update(p, 1 / FPS);
  }

  drawScene(p);
}
