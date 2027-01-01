import type p5 from "p5";
import { FONT_FAMILIES } from "@bicpema/lib/tokens/design-tokens.js";
import { state } from "./state.js";
import {
  computeFreqConst,
  computeStandingWaveDisplacement
} from "./physics.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";

/** 仮想キャンバス幅 */
const CANVAS_WIDTH = 1000;
/** 定在波を表す色 */
const WAVE_COLOR = [0, 100, 255] as const;
/** 管の輪郭線の太さ */
const PIPE_LINE_WEIGHT = 5;
/** 補足テキストのフォントサイズ */
const CAPTION_FONT_SIZE = 14;

/**
 * 定在波の振動の軌跡（複数位相の波形）を波レイヤーに描き直す。
 * @param p - p5インスタンス
 */
export function updateWaveLayer(p: p5) {
  if (!state.waveLayer) return;
  const waveLayer = state.waveLayer;
  const startX = (CANVAS_WIDTH - state.pipeL) / 2;
  waveLayer.clear();
  waveLayer.push();
  // 仮想座標で描いた波が、キャンバスの幅に関わらずレイヤーに収まるようにする
  waveLayer.scale(waveLayer.width / CANVAS_WIDTH);
  waveLayer.stroke(...WAVE_COLOR, 100);
  waveLayer.noFill();
  const freqConst = computeFreqConst(state.type, state.m_n, state.pipeL);
  const steps = 10;
  for (let i = 0; i < steps; i++) {
    const phase = p.map(i, 0, steps - 1, -p.HALF_PI, p.HALF_PI);
    const currentAmp = state.Amp * p.sin(phase);
    waveLayer.beginShape();
    for (let x = 0; x <= state.pipeL; x++) {
      const yVal = computeStandingWaveDisplacement(currentAmp, freqConst, x, 1);
      waveLayer.vertex(startX + x, state.pipeY + yVal);
    }
    waveLayer.endShape();
  }
  waveLayer.pop();
}

/**
 * 波レイヤーを仮想キャンバスの幅いっぱいに描画する。
 * @param p - p5インスタンス
 */
export function drawWaveLayer(p: p5) {
  const { waveLayer } = state;
  if (!waveLayer) return;
  const height = (CANVAS_WIDTH * waveLayer.height) / waveLayer.width;
  p.image(waveLayer, 0, 0, CANVAS_WIDTH, height);
}

/**
 * 現在時刻の定在波を描画し、実行中であれば時刻を進める。
 * @param p - p5インスタンス
 */
export function drawWave(p: p5) {
  const startX = (CANVAS_WIDTH - state.pipeL) / 2;
  const freqConst = computeFreqConst(state.type, state.m_n, state.pipeL);
  p.noFill();
  p.stroke(...WAVE_COLOR);
  p.strokeWeight(2);
  p.beginShape();
  const currentSin = p.sin(state.time);
  for (let x = 0; x <= state.pipeL; x++) {
    const yVal = computeStandingWaveDisplacement(
      state.Amp,
      freqConst,
      x,
      currentSin
    );
    p.vertex(startX + x, state.pipeY + yVal);
  }
  p.endShape();
  if (state.isRunning) {
    state.time += 0.05;
  }
}

/**
 * 管の輪郭、長さLの寸法線、両端の腹・節のラベルを描画する。
 * @param p - p5インスタンス
 */
export function drawUIContext(p: p5) {
  const pipeH = 100;
  const startX = (CANVAS_WIDTH - state.pipeL) / 2;
  const { type, pipeL, pipeY } = state;

  const dimY = pipeY + pipeH;
  const extensionStyle = { weight: 1, dashLength: 5, gapLength: 5 };
  for (const x of [startX, startX + pipeL]) {
    drawDashedLine(
      p,
      x,
      pipeY + pipeH / 2,
      x,
      dimY + 10,
      p.color(150),
      extensionStyle
    );
  }
  p.stroke(0);
  p.strokeWeight(1);
  p.line(startX, dimY, startX + pipeL, dimY);
  p.line(startX, dimY - 5, startX, dimY + 5);
  p.line(startX + pipeL, dimY - 5, startX + pipeL, dimY + 5);
  p.fill(0);
  p.noStroke();
  p.textAlign(p.CENTER);
  p.textSize(20);
  p.textFont("serif");
  p.text("L", startX + pipeL / 2, dimY + 25);

  p.stroke(0);
  p.strokeWeight(PIPE_LINE_WEIGHT);
  p.line(startX, pipeY - pipeH / 2, startX + pipeL, pipeY - pipeH / 2);
  p.line(startX, pipeY + pipeH / 2, startX + pipeL, pipeY + pipeH / 2);
  if (type === "closed") {
    p.line(
      startX + pipeL + PIPE_LINE_WEIGHT / 2,
      pipeY - pipeH / 2,
      startX + pipeL + PIPE_LINE_WEIGHT / 2,
      pipeY + pipeH / 2
    );
    drawLabels(p, "腹", "節", startX, pipeL, pipeY);
  } else {
    drawLabels(p, "腹", "腹", startX, pipeL, pipeY);
  }

  p.stroke(203, 201, 203);
  p.strokeWeight(3);
  p.line(startX, pipeY - pipeH / 2, startX + pipeL, pipeY - pipeH / 2);
  p.line(startX, pipeY + pipeH / 2, startX + pipeL, pipeY + pipeH / 2);
  if (type === "closed") {
    p.line(
      startX + pipeL + PIPE_LINE_WEIGHT / 2,
      pipeY - pipeH / 2,
      startX + pipeL + PIPE_LINE_WEIGHT / 2,
      pipeY + pipeH / 2
    );
    drawLabels(p, "腹", "節", startX, pipeL, pipeY);
  } else {
    drawLabels(p, "腹", "腹", startX, pipeL, pipeY);
  }
}

/**
 * 管の両端に腹・節のラベルを描画する。
 * @param p - p5インスタンス
 * @param left - 左端のラベル
 * @param right - 右端のラベル
 * @param x - 管の左端のX座標
 * @param l - 管の長さ
 * @param y - 管の中心のY座標
 */
function drawLabels(
  p: p5,
  left: string,
  right: string,
  x: number,
  l: number,
  y: number
) {
  p.fill(0);
  p.noStroke();
  p.textSize(16);
  p.textAlign(p.CENTER);
  p.text(left, x, y + 70);
  p.text(right, x + l, y + 70);
}

/**
 * 管の種類に応じた波長と固有振動数の式を描画する。
 * @param p - p5インスタンス
 */
export function drawFormula(p: p5) {
  const { type, m_n } = state;
  const formulaY = 400;
  const centerX = 500;
  p.fill(0);
  p.noStroke();
  p.textAlign(p.CENTER);
  p.textSize(22);
  p.textFont("serif");
  if (type === "closed") {
    p.text(`波長: λ(m) = 4L / ${m_n}`, centerX, formulaY);
    p.text(`固有振動数: f(m) = (V / 4L) × ${m_n}`, centerX, formulaY + 45);
    p.textSize(CAPTION_FONT_SIZE);
    p.textFont(FONT_FAMILIES.body);
    p.fill(100);
    p.text("(m = 1, 3, 5, ...)", centerX, formulaY + 70);
  } else {
    p.text(`波長: λ(n) = 2L / ${m_n}`, centerX, formulaY);
    p.text(`固有振動数: f(n) = (V / 2L) × ${m_n}`, centerX, formulaY + 45);
    p.textSize(CAPTION_FONT_SIZE);
    p.textFont(FONT_FAMILIES.body);
    p.fill(100);
    p.text("(n = 1, 2, 3, ...)", centerX, formulaY + 70);
  }
}
