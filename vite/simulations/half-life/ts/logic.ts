import type p5 from "p5";
import { state } from "./state.js";
import { computeDecayFraction } from "./physics.js";
import { updateDecayGraph } from "./graph.js";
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

  updateDecayGraph();

  const currentDecayRate = computeDecayFraction(
    state.halfLife,
    state.currentTime
  );

  drawAtomGrid(p, 750, 80, 200, currentDecayRate);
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
