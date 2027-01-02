// water-scene.ts は、水流モデルの立体に重ねる、電圧・電流・抵抗の表示を描画するファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import {
  CURRENT_COLOR,
  FONT_SIZE,
  RESISTANCE_COLOR,
  TEXT_COLOR,
  VOLTAGE_COLOR
} from "./constants.js";
import { state } from "./state.js";
import { toScreen } from "./water-solid.js";
import {
  BASE_Y,
  CHANNEL_WIDTH,
  RETURN_Z,
  SCENE,
  LIFT_X
} from "./water-model.js";

/** 坂の下端から、落差を示す矢印までの距離 */
const ARROW_DISTANCE = 22;

/** 操作の案内の文字の大きさ */
const HINT_FONT_SIZE = 14;

/**
 * 立体に重なっても読めるよう、白い縁を付けて文字を描画する。
 * @param p - 描画先
 * @param text - 文字
 * @param x - X座標
 * @param y - Y座標
 * @param color - 文字の色
 */
function drawLabel(
  p: p5.Graphics,
  text: string,
  x: number,
  y: number,
  color: readonly [number, number, number]
): void {
  p.stroke(255);
  p.strokeWeight(4);
  p.fill(...color);
  p.text(text, x, y);
}

/**
 * 抵抗の上端と下端の落差と、電圧・抵抗の値を描画する。
 * @param p - 描画先
 */
function drawSlopeLabels(p: p5.Graphics): void {
  const color = p.color(...VOLTAGE_COLOR);
  state.water.slopes.forEach(({ from, to }, i) => {
    const { resistance, voltage } = state.circuit.resistors[i];
    const arrowX = to.x + ARROW_DISTANCE;
    const start = toScreen(from);
    const top = toScreen({ x: arrowX, y: from.y, z: from.z });
    const bottom = toScreen({ x: arrowX, y: to.y, z: to.z });
    const arrowMiddleY = (top.y + bottom.y) / 2;
    drawDashedLine(p, start.x, start.y, top.x, top.y, color);
    drawArrow(p, top.x, arrowMiddleY, top.x, top.y, color);
    drawArrow(p, top.x, arrowMiddleY, bottom.x, bottom.y, color);

    p.textAlign(p.LEFT, p.CENTER);
    drawLabel(
      p,
      `V${i + 1} = ${voltage.toFixed(1)} V`,
      top.x + 8,
      arrowMiddleY,
      VOLTAGE_COLOR
    );
    const middle = toScreen({
      x: (from.x + to.x) / 2,
      y: (from.y + to.y) / 2,
      z: from.z
    });
    // 並列の奥の水路は、手前の水路と重ならないよう上側に書く
    const isBack = from.z < 0;
    p.textAlign(isBack ? p.LEFT : p.RIGHT, p.CENTER);
    drawLabel(
      p,
      `R${i + 1} = ${resistance} Ω`,
      middle.x + (isBack ? 12 : -16),
      middle.y + (isBack ? -16 : 46),
      RESISTANCE_COLOR
    );
  });
}

/**
 * 水流モデルの表示を描画する。
 * @param p - 描画先
 */
export function drawWaterLabels(p: p5.Graphics): void {
  p.push();
  p.textSize(FONT_SIZE);
  drawSlopeLabels(p);

  p.textAlign(p.LEFT, p.CENTER);
  p.textSize(HINT_FONT_SIZE);
  drawLabel(p, "ドラッグで向きを変えられます", 10, 12, TEXT_COLOR);
  p.textSize(FONT_SIZE);

  const pump = toScreen({ x: LIFT_X, y: state.water.topY, z: 0 });
  p.textAlign(p.LEFT, p.CENTER);
  drawLabel(p, "ポンプ（電源）", pump.x - 30, pump.y - 48, TEXT_COLOR);
  drawLabel(
    p,
    `V = ${state.voltage} V`,
    pump.x - 30,
    pump.y - 27,
    VOLTAGE_COLOR
  );

  const flow = toScreen({
    x: SCENE.width / 2,
    y: BASE_Y,
    z: RETURN_Z + CHANNEL_WIDTH / 2
  });
  p.textAlign(p.CENTER, p.CENTER);
  drawLabel(
    p,
    `水の流量（電流） I = ${state.circuit.totalCurrent.toFixed(2)} A`,
    flow.x,
    flow.y + 42,
    CURRENT_COLOR
  );
  p.pop();
}
