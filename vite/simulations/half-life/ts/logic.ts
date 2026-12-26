import type p5 from "p5";
import { drawAxes } from "@bicpema/lib/components/axes.js";
import { CoordinateSystem } from "@bicpema/lib/components/coordinate-system.js";
import { state } from "./state.js";
import { computeDecayFraction, computeRemainingCount } from "./physics.js";
import {
  HALF_LIFE_IODINE_131,
  HALF_LIFE_CARBON_14,
  HALF_LIFE_CESIUM_137
} from "./constants.js";
import { drawAtomDiagram } from "@bicpema/lib/components/atom-diagram.js";

/**
 * 原子配列を初期化する（各原子に 0〜1 のランダムしきい値を設定）。
 */
export function initAtoms() {
  state.atoms = [];
  for (let i = 0; i < state.N0; i++) {
    state.atoms.push(Math.random());
  }
}

/**
 * シミュレーション全体を描画する。
 * @param p - p5インスタンス。
 */
export function drawSimulation(p: p5) {
  p.background(255);

  if (state.isRunning) {
    state.currentTime += state.T;
  }
  if (state.currentTime > state.maxYears) {
    state.currentTime = 0;
    initAtoms();
  }

  const padding = 80;
  const graphW = 840;
  const bottomY = 420;
  const topY = 100;

  drawHalfLifeGuides(p, padding, graphW, bottomY, topY);
  drawGraphAxes(p, padding, graphW, bottomY, topY);
  drawDecayCurve(p, padding, graphW, bottomY, topY);

  const currentDecayRate = computeDecayFraction(
    state.halfLife,
    state.currentTime
  );
  const markerX = p.map(
    state.currentTime,
    0,
    state.maxYears,
    padding,
    padding + graphW
  );
  const markerY = p.map(
    currentDecayRate * state.N0,
    0,
    state.N0,
    bottomY,
    topY
  );
  p.fill("#F32121");
  p.noStroke();
  p.ellipse(markerX, markerY, 10, 10);

  drawAtomGrid(p, 750, 80, 200, currentDecayRate);
}

/**
 * X・Y 軸と軸ラベルを描画する。
 * @param p - p5インスタンス。
 * @param pad - 左右のパディング。
 * @param w - グラフの幅。
 * @param bY - グラフ下端のY座標。
 * @param tY - グラフ上端のY座標。
 */
function drawGraphAxes(p: p5, pad: number, w: number, bY: number, tY: number) {
  const isIodine = state.halfLife === HALF_LIFE_IODINE_131;
  const isCarbon = state.halfLife === HALF_LIFE_CARBON_14;
  let yLabel: string | undefined;
  if (isIodine) yLabel = "ヨウ素の量";
  else if (isCarbon) yLabel = "炭素の量";

  drawAxes(p, new CoordinateSystem({ originX: pad, originY: bY }), {
    xLabel: isIodine ? "経過日数 (日)" : "経過年数 (年)",
    yLabel,
    yLabelVertical: true,
    extent: { right: pad + w + 10, top: tY - 35 },
    labelFontSize: 13,
    xLabelPosition: { x: pad + w / 2, y: bY + 50 },
    yLabelPosition: { x: pad - 50, y: (bY + tY) / 2 }
  });
}

/**
 * 半減期ガイド線（点線グリッド）を描画する。
 * @param p - p5インスタンス。
 * @param pad - 左右のパディング。
 * @param w - グラフの幅。
 * @param bY - グラフ下端のY座標。
 * @param tY - グラフ上端のY座標。
 */
function drawHalfLifeGuides(
  p: p5,
  pad: number,
  w: number,
  bY: number,
  tY: number
) {
  for (let i = 0; i <= 4; i++) {
    const t_half = state.halfLife * i;
    const amount = computeRemainingCount(state.N0, state.halfLife, t_half);
    const x = p.map(t_half, 0, state.maxYears, pad, pad + w);
    const y = p.map(amount, 0, state.N0, bY, tY);

    p.stroke(72, 192, 225);
    p.strokeWeight(1);
    p.line(x, bY, x, y);
    p.line(pad, y, x, y);

    p.fill(0);
    p.noStroke();
    p.textSize(12);
    p.textAlign(p.CENTER, p.TOP);
    p.text(i * state.halfLife, x, bY + 5);
    p.textAlign(p.RIGHT, p.CENTER);
    if (i === 0) {
      p.text("1", pad - 5, y);
    } else {
      p.text("1/" + 2 ** i, pad - 5, y);
    }
  }
}

/**
 * 放射性崩壊曲線を描画する。
 * @param p - p5インスタンス。
 * @param pad - 左右のパディング。
 * @param w - グラフの幅。
 * @param bY - グラフ下端のY座標。
 * @param tY - グラフ上端のY座標。
 */
function drawDecayCurve(p: p5, pad: number, w: number, bY: number, tY: number) {
  p.noFill();
  p.stroke(0);
  p.strokeWeight(3);
  p.beginShape();
  for (let t = 0; t <= state.maxYears; t += state.T) {
    const n_t = computeRemainingCount(state.N0, state.halfLife, t);
    const x = p.map(t, 0, state.maxYears, pad, pad + w);
    const y = p.map(n_t, 0, state.N0, bY, tY);
    p.vertex(x, y);
  }
  p.endShape();
}

/**
 * 原子グリッドパネルを描画する。
 * @param p - p5インスタンス。
 * @param xStart - グリッド左上のX座標。
 * @param yStart - グリッド左上のY座標。
 * @param size - グリッドの一辺のサイズ。
 * @param decayRate - 現在の崩壊率（0〜1）。
 */
function drawAtomGrid(
  p: p5,
  xStart: number,
  yStart: number,
  size: number,
  decayRate: number
) {
  const cols = state.n;
  const spacing = size / cols;
  const atomSize = spacing;
  state.count = 0;

  p.push();
  p.translate(xStart, yStart);
  p.rectMode(p.CENTER);
  p.noStroke();
  p.fill("#A6DAF1");
  p.rect(-50, size / 2, size * 2.75, size * 1.5, 20, 20);
  p.fill(255, 252, 230);
  p.rect(size / 2, size / 2, size * 1.05, size * 1.05, 10, 10);

  for (let i = 0; i < state.N0; i++) {
    const row = Math.floor(i / cols);
    const col = i % cols;
    if (decayRate < state.atoms[i]) {
      p.fill(30, 127, 180);
      state.count++;
    } else {
      p.fill(225, 84, 54);
    }
    p.ellipse(
      atomSize / 2 + col * spacing,
      atomSize / 2 + row * spacing,
      atomSize,
      atomSize
    );
  }

  // 崩壊前後の原子画像と個数テキストを左側に描画（ループ後に count が確定）
  if (state.img) {
    const imgX = -310;
    const imgY = 45;
    p.noStroke();
    drawAtomDiagram(
      p,
      state.img,
      imgX,
      imgY,
      state.img.width * 0.3,
      state.img.height * 0.3
    );
    p.fill(0);
    p.textLeading(20);
    p.textSize(16);
    p.textAlign(p.LEFT, p.CENTER);
    p.text("放射線", imgX + 200, imgY + 45);
    p.textAlign(p.CENTER, p.TOP);
    if (state.halfLife === HALF_LIFE_IODINE_131) {
      p.text("ヨウ素131", imgX + 45, imgY + 110);
      p.text("キセノン131", imgX + 276, imgY + 110);
    } else if (state.halfLife === HALF_LIFE_CARBON_14) {
      p.text("炭素14", imgX + 45, imgY + 110);
      p.text("窒素14", imgX + 276, imgY + 110);
    } else if (state.halfLife === HALF_LIFE_CESIUM_137) {
      p.text("セシウム137", imgX + 55, imgY + 110);
      p.text("バリウム137", imgX + 266, imgY + 110);
    }
    p.textSize(20);
    p.text(state.N0 - state.count + "個", imgX + 45, imgY + 150);
    p.text(state.count + "個", imgX + 276, imgY + 150);
  }

  p.fill(0);
  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(20);
  p.noStroke();
  p.text("半減期シミュレーター", size / 2, -20);
  p.text(state.N0 + "個", 150, size * 1.125);
  p.textAlign(p.LEFT, p.CENTER);
  p.text("原子の数", 0, size * 1.125);
  p.pop();
}
