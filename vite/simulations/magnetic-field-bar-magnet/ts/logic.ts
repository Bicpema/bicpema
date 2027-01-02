// logic.ts はシミュレーションの描画を定義するファイルです。磁場の計算は physics.ts にあります。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  ARROW_HEAD_SIZE,
  ARROW_INTERVAL,
  ARROW_OFFSET,
  ARROW_TAIL_LENGTH,
  BACKGROUND_COLOR,
  COMPASS_RADIUS,
  HANDLE_RADIUS,
  MAGNET_LENGTH,
  MAGNET_WIDTH,
  V_H,
  V_W
} from "./constants.js";
import { handlePosition } from "./element-function.js";
import {
  computeFieldAngle,
  computeFieldLines,
  polesOf,
  type FieldLine,
  type Magnet
} from "./physics.js";
import { state, type Palette } from "./state.js";

/**
 * 磁力線に沿って、磁場の向きを示す矢印を一定の間隔で描く。
 * @param p - p5インスタンス
 * @param line - 磁力線
 * @param color - 矢印の色
 */
function drawDirectionArrows(p: p5, line: FieldLine, color: p5.Color): void {
  let length = 0;
  let nextArrow = ARROW_OFFSET;
  for (let i = 1; i < line.length; i++) {
    const from = line[i - 1];
    const to = line[i];
    const segment = Math.hypot(to.x - from.x, to.y - from.y);
    length += segment;
    if (length >= nextArrow) {
      nextArrow = length + ARROW_INTERVAL;
      // 線分の長さによらず同じ大きさの矢印になるよう、向きだけを使う
      const tailX = to.x - ((to.x - from.x) / segment) * ARROW_TAIL_LENGTH;
      const tailY = to.y - ((to.y - from.y) / segment) * ARROW_TAIL_LENGTH;
      if (to.x >= 0 && to.x <= V_W && to.y >= 0 && to.y <= V_H) {
        drawArrow(p, tailX, tailY, to.x, to.y, color, {
          weight: 1,
          headSize: ARROW_HEAD_SIZE
        });
      }
    }
  }
}

/**
 * 磁力線と向きの矢印を描く。
 * @param p - p5インスタンス
 * @param color - 磁力線の色
 */
function drawFieldLines(p: p5, color: p5.Color): void {
  p.push();
  p.noFill();
  p.stroke(color);
  p.strokeWeight(1.5);
  // 点の数が多いため、p.vertex()より軽いCanvas APIで1つのパスにまとめて描く
  const context = p.drawingContext as CanvasRenderingContext2D;
  context.beginPath();
  for (const line of state.fieldLines) {
    line.forEach(({ x, y }, i) => {
      if (i === 0) context.moveTo(x, y);
      else context.lineTo(x, y);
    });
  }
  context.stroke();
  p.pop();
  for (const line of state.fieldLines) drawDirectionArrows(p, line, color);
}

/**
 * 棒磁石を描く。文字は磁石の向きによらず正立させる。
 * @param p - p5インスタンス
 * @param magnet - 棒磁石
 * @param isSelected - 選択中か
 * @param colors - 色
 */
function drawMagnet(
  p: p5,
  magnet: Magnet,
  isSelected: boolean,
  colors: Palette
): void {
  const half = MAGNET_LENGTH / 2;
  const radian = (-magnet.angle * Math.PI) / 180;
  p.push();
  p.translate(magnet.x, magnet.y);
  p.rotate(radian);
  p.noStroke();
  p.fill(colors.north);
  p.rect(0, -MAGNET_WIDTH / 2, half, MAGNET_WIDTH);
  p.fill(colors.south);
  p.rect(-half, -MAGNET_WIDTH / 2, half, MAGNET_WIDTH);
  if (isSelected) {
    p.noFill();
    p.stroke(30);
    p.strokeWeight(3);
    p.rect(-half, -MAGNET_WIDTH / 2, MAGNET_LENGTH, MAGNET_WIDTH);
  }
  p.noStroke();
  p.fill(255);
  p.textSize(26);
  p.textAlign(p.CENTER, p.CENTER);
  for (const [label, x] of [
    ["N", half * 0.55],
    ["S", -half * 0.55]
  ] as const) {
    p.push();
    p.translate(x, 0);
    p.rotate(-radian);
    p.text(label, 0, 0);
    p.pop();
  }
  p.pop();
}

/**
 * 選択中の棒磁石の回転ハンドルを描く。
 * @param p - p5インスタンス
 * @param magnet - 棒磁石
 */
function drawHandle(p: p5, magnet: Magnet): void {
  const { x, y } = handlePosition(magnet);
  p.push();
  p.stroke(30);
  p.strokeWeight(2);
  p.fill(255);
  p.circle(x, y, HANDLE_RADIUS * 2);
  p.noFill();
  p.strokeWeight(1.5);
  // 回転できることを示す弧
  p.arc(x, y, HANDLE_RADIUS, HANDLE_RADIUS, 0, Math.PI * 1.5);
  p.pop();
}

/**
 * 方位磁針を描く。
 * @param p - p5インスタンス
 * @param colors - 色
 */
function drawCompass(p: p5, colors: Palette): void {
  const needle = COMPASS_RADIUS - 6;
  p.push();
  p.translate(state.compass.x, state.compass.y);
  p.stroke(60);
  p.strokeWeight(3);
  p.fill(255);
  p.circle(0, 0, COMPASS_RADIUS * 2);
  p.rotate((-state.compassAngle * Math.PI) / 180);
  p.noStroke();
  p.fill(colors.north);
  p.triangle(needle, 0, 0, -7, 0, 7);
  p.fill(colors.south);
  p.triangle(-needle, 0, 0, -7, 0, 7);
  p.fill(255);
  p.circle(0, 0, 4);
  p.pop();
}

/** 変更があった場合だけ磁力線を計算し直し、方位磁針の向きを磁場に合わせる。 */
function updateField(): void {
  if (state.fieldDirty && state.showFieldLines) {
    state.fieldLines = computeFieldLines(state.magnets);
    state.fieldDirty = false;
  }
  // 磁場が0で向きが決まらない場合は、直前の向きを保つ
  state.compassAngle =
    computeFieldAngle(polesOf(state.magnets), state.compass) ??
    state.compassAngle;
}

/**
 * 変更があった場合だけ、画面全体を描き直す。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5): void {
  const { colors } = state;
  if (!state.dirty || !colors) return;
  state.dirty = false;
  updateField();

  p.push();
  p.scale(p.width / V_W);
  p.background(BACKGROUND_COLOR);
  if (state.showFieldLines) drawFieldLines(p, colors.line);
  state.magnets.forEach((magnet, i) => {
    drawMagnet(p, magnet, i === state.selected, colors);
  });
  drawHandle(p, state.magnets[state.selected]);
  drawCompass(p, colors);
  p.pop();
}
