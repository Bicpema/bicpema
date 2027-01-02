// circuit-diagram.ts は、水流モデルと同じ条件の電気回路図を描画するファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  CURRENT_COLOR,
  FONT_SIZE,
  RESISTANCE_COLOR,
  TEXT_COLOR,
  VOLTAGE_COLOR
} from "./constants.js";
import { state } from "./state.js";

/** 導線の左端・右端・上端・下端の位置 */
const LEFT = 30;
const RIGHT = 320;
const TOP = 50;
const BOTTOM = 190;
/** 電源と、縦向きの抵抗の中心の高さ */
const MIDDLE = (TOP + BOTTOM) / 2;
/** 並列の抵抗の位置 */
const PARALLEL_X = [135, 245];
/** 抵抗の記号の長さと太さ */
const RESISTOR = { length: 56, thickness: 18 };
/** 電源の記号の、極板の間隔 */
const PLATE_GAP = 10;
/** 値の行の高さ */
const LINE_HEIGHT = 21;

/**
 * 電源と、電源につながる左側の導線を描画する。長い極板が正極。
 * @param p - 描画先
 */
function drawBattery(p: p5.Graphics): void {
  const top = MIDDLE - PLATE_GAP / 2;
  const bottom = MIDDLE + PLATE_GAP / 2;
  p.line(LEFT, TOP, LEFT, top);
  p.line(LEFT, bottom, LEFT, BOTTOM);
  p.line(LEFT - 18, top, LEFT + 18, top);
  p.strokeWeight(5);
  p.line(LEFT - 9, bottom, LEFT + 9, bottom);
  p.strokeWeight(2);
}

/**
 * 抵抗の記号を描画する。
 * @param p - 描画先
 * @param x - 中心のX座標
 * @param y - 中心のY座標
 * @param vertical - 縦向きならtrue
 */
function drawResistor(
  p: p5.Graphics,
  x: number,
  y: number,
  vertical: boolean
): void {
  const { length, thickness } = RESISTOR;
  const width = vertical ? thickness : length;
  const height = vertical ? length : thickness;
  p.rect(x - width / 2, y - height / 2, width, height);
}

/**
 * 抵抗の番号と、抵抗値・電圧・電流を縦に並べて描画する。
 * @param p - 描画先
 * @param index - 抵抗の番号（0から）
 * @param x - 左端のX座標
 * @param y - 1行目の中心のY座標
 */
function drawValues(p: p5.Graphics, index: number, x: number, y: number): void {
  const { resistance, voltage, current } = state.circuit.resistors[index];
  p.fill(...RESISTANCE_COLOR);
  p.text(`R${index + 1}: ${resistance} Ω`, x, y);
  p.fill(...VOLTAGE_COLOR);
  p.text(`${voltage.toFixed(1)} V`, x, y + LINE_HEIGHT);
  p.fill(...CURRENT_COLOR);
  p.text(`${current.toFixed(2)} A`, x, y + LINE_HEIGHT * 2);
}

/**
 * 電気回路図を描画する。
 * @param p - 描画先
 */
export function drawCircuitDiagram(p: p5.Graphics): void {
  const { circuitType, circuit, voltage } = state;
  const isParallel = circuitType === "parallel";
  const resistorX = circuitType === "series" ? [115, 245] : [180];

  p.push();
  p.stroke(...TEXT_COLOR);
  p.strokeWeight(2);
  p.fill(255);
  const right = isParallel ? PARALLEL_X[1] : RIGHT;
  p.line(LEFT, TOP, right, TOP);
  p.line(LEFT, BOTTOM, right, BOTTOM);
  drawBattery(p);
  if (isParallel) {
    for (const x of PARALLEL_X) {
      p.line(x, TOP, x, BOTTOM);
      drawResistor(p, x, MIDDLE, true);
    }
  } else {
    p.line(RIGHT, TOP, RIGHT, BOTTOM);
    for (const x of resistorX) drawResistor(p, x, TOP, false);
  }
  // 電源の正極から流れ出す電流の向き
  drawArrow(p, LEFT, TOP, LEFT + 42, TOP, p.color(...CURRENT_COLOR));

  p.noStroke();
  p.textSize(FONT_SIZE);
  p.textAlign(p.LEFT, p.CENTER);
  p.fill(...TEXT_COLOR);
  p.text("電気回路図", 0, 10);
  p.fill(...RESISTANCE_COLOR);
  p.text(`合成抵抗 ${circuit.totalResistance.toFixed(1)} Ω`, 170, 10);
  p.fill(...CURRENT_COLOR);
  p.text("I", LEFT + 20, TOP - 16);
  p.fill(...VOLTAGE_COLOR);
  p.text(`${voltage} V`, LEFT + 14, MIDDLE + 28);

  if (isParallel) {
    PARALLEL_X.forEach((x, i) =>
      drawValues(p, i, x + 14, MIDDLE - LINE_HEIGHT)
    );
  } else {
    resistorX.forEach((x, i) => drawValues(p, i, x - 28, TOP + 28));
  }
  p.pop();
}
