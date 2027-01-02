// water-scene.ts は水流モデルを描画するファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import {
  CURRENT_COLOR,
  FONT_SIZE,
  RESISTANCE_COLOR,
  TEXT_COLOR,
  VOLTAGE_COLOR,
  WALL_COLOR,
  WATER_COLOR
} from "./constants.js";
import { state } from "./state.js";
import {
  BASE_Y,
  CHANNEL_WIDTH,
  forEachDrop,
  PUMP_X,
  RETURN_Y,
  RIGHT_X
} from "./water-model.js";

/** 水路の中心から水面までの高さ */
const SURFACE = CHANNEL_WIDTH / 2;
/** 水路の壁の厚さ */
const WALL_THICKNESS = 4;
/** ポンプの中心の高さ */
const PUMP_Y = 365;
/** ポンプの半径 */
const PUMP_RADIUS = 29;
/** 羽根車が1rad回る間に流れる水の面積 */
const AREA_PER_RADIAN = 2000;

/**
 * 水路の壁と水を描画する。
 * @param p - p5インスタンス
 */
function drawChannels(p: p5): void {
  const { streams } = state.water;
  p.stroke(...WALL_COLOR);
  for (const { channels } of streams) {
    for (const { x1, y1, x2, y2, width, closed } of channels) {
      // 開いた水路は壁を下へずらし、上側に水面が見えるようにする
      const shift = closed ? 0 : WALL_THICKNESS;
      p.strokeWeight(width + WALL_THICKNESS * 2);
      p.line(x1, y1 + shift, x2, y2 + shift);
    }
  }
  p.stroke(...WATER_COLOR);
  for (const { channels } of streams) {
    for (const { x1, y1, x2, y2, width } of channels) {
      p.strokeWeight(width);
      p.line(x1, y1, x2, y2);
    }
  }
}

/**
 * 流れる水の粒を描画する。
 * @param p - p5インスタンス
 */
function drawDrops(p: p5): void {
  p.noStroke();
  p.fill(255, 255, 255, 220);
  state.water.streams.forEach((stream, i) => {
    forEachDrop(stream, state.flowedAreas[i], (x, y, width) => {
      p.circle(x, y, Math.min(7, width * 0.7));
    });
  });
}

/**
 * 電源にあたるポンプを描画する。羽根車は電流に応じて回る。
 * @param p - p5インスタンス
 */
function drawPump(p: p5): void {
  p.push();
  p.translate(PUMP_X, PUMP_Y);
  p.stroke(...WALL_COLOR);
  p.strokeWeight(WALL_THICKNESS);
  p.fill(255);
  p.circle(0, 0, PUMP_RADIUS * 2);
  p.rotate(state.flowedAreas[0] / AREA_PER_RADIAN);
  p.stroke(...VOLTAGE_COLOR);
  for (let i = 0; i < 3; i++) {
    p.line(0, 0, 0, -PUMP_RADIUS * 0.65);
    p.rotate((Math.PI * 2) / 3);
  }
  p.pop();

  p.textAlign(p.LEFT, p.CENTER);
  p.fill(...TEXT_COLOR);
  p.text("ポンプ", 90, 356);
  p.fill(...VOLTAGE_COLOR);
  p.text(`V = ${state.voltage} V`, 90, 380);
}

/**
 * 抵抗にあたる坂の高低差と、電圧・抵抗・電流の値を描画する。
 * @param p - p5インスタンス
 */
function drawSlopeLabels(p: p5): void {
  const voltageColor = p.color(...VOLTAGE_COLOR);
  state.water.slopes.forEach(({ startX, startY, endX, endY }, i) => {
    const { resistance, voltage, current } = state.circuit.resistors[i];
    const arrowX = endX + 14;
    const top = startY - SURFACE;
    const bottom = endY - SURFACE;
    drawDashedLine(p, startX, top, arrowX + 10, top, voltageColor);
    drawArrow(p, arrowX, (top + bottom) / 2, arrowX, top, voltageColor);
    drawArrow(p, arrowX, (top + bottom) / 2, arrowX, bottom, voltageColor);

    p.noStroke();
    p.textAlign(p.CENTER, p.CENTER);
    p.fill(...VOLTAGE_COLOR);
    p.text(`V${i + 1} = ${voltage.toFixed(1)} V`, arrowX, top - 14);
    const centerX = (startX + endX) / 2;
    p.fill(...RESISTANCE_COLOR);
    p.text(`R${i + 1} = ${resistance} Ω`, centerX + 26, 356);
    p.fill(...CURRENT_COLOR);
    p.text(`I${i + 1} = ${current.toFixed(2)} A`, centerX + 26, 380);
  });
}

/**
 * 水流モデルを描画する。
 * @param p - p5インスタンス
 */
export function drawWaterModel(p: p5): void {
  p.push();
  drawChannels(p);
  drawDrops(p);
  // 電圧0Vに対応する水面
  drawDashedLine(
    p,
    PUMP_X + 30,
    BASE_Y - SURFACE,
    RIGHT_X + SURFACE,
    BASE_Y - SURFACE,
    p.color(...WALL_COLOR)
  );
  p.noStroke();
  p.textSize(FONT_SIZE);
  drawPump(p);
  drawSlopeLabels(p);

  p.textAlign(p.CENTER, p.CENTER);
  p.fill(...CURRENT_COLOR);
  p.text(
    `水の流量（電流） I = ${state.circuit.totalCurrent.toFixed(2)} A`,
    400,
    RETURN_Y + 38
  );
  p.pop();
}
