// section.ts は地下の断面図を描画するファイルです。

import type p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import {
  AXIS_COLOR,
  GROUND_COLOR,
  HYPOCENTER,
  P_COLOR,
  S_COLOR,
  SECTION_SIZE,
  SKY_COLOR,
  STATION_NAMES,
  TEXT_COLOR
} from "./constants.js";
import { drawLabel } from "./label.js";
import {
  calculateArrivalTime,
  calculatePDisplacement,
  calculateSDisplacement,
  type Position
} from "./physics.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/** 断面図の左端のx座標 */
const SECTION_LEFT = 30;
/** 空の上端のy座標 */
const SKY_TOP = 37;
/** 地表のy座標 */
const SURFACE_Y = 78;
/** 1 kmあたりの長さ (px)。縦と横で同じにして、距離を正しく比べられるようにする */
const PIXELS_PER_KM = 3;
/** 断面図の右端のx座標 */
const SECTION_RIGHT = SECTION_LEFT + SECTION_SIZE.width * PIXELS_PER_KM;
/** 断面図の下端のy座標 */
const SECTION_BOTTOM = SURFACE_Y + SECTION_SIZE.depth * PIXELS_PER_KM;
/** 波面の内側を塗る色の不透明度 */
const WAVE_AREA_ALPHA = 38;
/** 波面に名前を表示する、半径の下限 (px) */
const WAVE_LABEL_MIN_RADIUS = 110;
/** P波の波面の名前の、震源からの深さ (px)。観測点を置くことの多い地表付近を避ける */
const P_LABEL_OFFSET = 50;
/** S波の波面の名前の、震源からの深さ (px)。P波の名前と重ならない高さにする */
const S_LABEL_OFFSET = 30;
/** 縮尺を示す線の長さ (km) */
const SCALE_BAR_LENGTH = 50;

/** 観測点の円の直径 */
const STATION_DIAMETER = 24;
/** 観測点をつかめる距離 (km)。指でも押せるように、円より大きくする */
export const HIT_RADIUS = 26 / PIXELS_PER_KM;

/** 揺れの状態 */
type ShakeStatus = "none" | "P" | "S";

/** 揺れの状態ごとの、観測点の色 */
const STATUS_COLORS: Record<ShakeStatus, readonly [number, number, number]> = {
  none: [TEXT_COLOR, TEXT_COLOR, TEXT_COLOR],
  P: P_COLOR,
  S: S_COLOR
};

/**
 * 断面図の中の位置を、canvasの座標に変換する。
 * @param position - 位置 (km)
 * @returns canvasの座標
 */
export function toCanvasPoint({ x, depth }: Position) {
  return {
    x: SECTION_LEFT + x * PIXELS_PER_KM,
    y: SURFACE_Y + depth * PIXELS_PER_KM
  };
}

/**
 * canvasの座標を、断面図の中の位置に変換する。
 * @param x - x座標
 * @param y - y座標
 * @returns 位置 (km)
 */
export function toPosition(x: number, y: number): Position {
  return {
    x: (x - SECTION_LEFT) / PIXELS_PER_KM,
    depth: (y - SURFACE_Y) / PIXELS_PER_KM
  };
}

/**
 * 観測点に到着している波から、揺れの状態を求める。
 * @param distance - 震源距離 (km)
 * @returns 揺れの状態
 */
function getShakeStatus(distance: number): ShakeStatus {
  if (state.time === 0) return "none";
  if (state.time >= calculateArrivalTime(distance, state.sSpeed)) return "S";
  if (state.time >= calculateArrivalTime(distance, state.pSpeed)) return "P";
  return "none";
}

/**
 * 震源から円状に広がる波面を描画する。
 * @param p - p5インスタンス
 * @param speed - 波の速さ (km/s)
 * @param color - 波の色
 * @param name - 波の名前
 * @param labelOffset - 震源の高さから名前までの、縦方向の長さ (px)
 */
function drawWaveFront(
  p: p5,
  speed: number,
  color: readonly [number, number, number],
  name: string,
  labelOffset: number
) {
  const radius = speed * state.time * PIXELS_PER_KM;
  if (radius === 0) return;
  const center = toCanvasPoint(HYPOCENTER);
  p.stroke(...color);
  p.strokeWeight(3);
  p.fill(...color, WAVE_AREA_ALPHA);
  p.circle(center.x, center.y, radius * 2);
  if (radius >= WAVE_LABEL_MIN_RADIUS) {
    drawLabel(
      p,
      name,
      center.x + Math.sqrt(radius ** 2 - labelOffset ** 2) - 8,
      center.y + labelOffset,
      {
        size: 15,
        color,
        align: p.RIGHT
      }
    );
  }
}

/**
 * 震源から観測点への線と、到着した波で揺れる観測点を描画する。
 * @param p - p5インスタンス
 */
function drawStations(p: p5) {
  const source = toCanvasPoint(HYPOCENTER);
  const distances = getDistances();
  for (const station of state.stations) {
    const { x, y } = toCanvasPoint(station);
    drawDashedLine(p, source.x, source.y, x, y, p.color(AXIS_COLOR), {
      weight: 1
    });
  }
  for (const [index, station] of state.stations.entries()) {
    const point = toCanvasPoint(station);
    const distance = distances[index];
    // 波の進む向き。震源と同じ位置では水平とする
    const ux = distance === 0 ? 1 : (station.x - HYPOCENTER.x) / distance;
    const uy =
      distance === 0 ? 0 : (station.depth - HYPOCENTER.depth) / distance;
    const along = calculatePDisplacement(distance, state.time, state.pSpeed);
    const across = calculateSDisplacement(distance, state.time, state.sSpeed);
    const x = point.x + along * ux + across * uy;
    const y = point.y + along * uy - across * ux;
    const status = getShakeStatus(distance);
    const color = STATUS_COLORS[status];

    if (index === state.selectedIndex) {
      p.noFill();
      p.stroke(...color);
      p.strokeWeight(2);
      p.circle(x, y, STATION_DIAMETER + 8);
    }
    p.stroke(255);
    p.strokeWeight(1.5);
    p.fill(...color);
    p.circle(x, y, STATION_DIAMETER);
    drawLabel(p, STATION_NAMES[index], x, y, {
      size: 15,
      color: [255, 255, 255],
      align: p.CENTER
    });
    if (status !== "none") {
      drawLabel(p, `${status}波到着`, point.x, point.y - 33, {
        size: 13,
        color,
        align: p.CENTER
      });
    }
  }
}

/**
 * 地下の断面図に、震源から広がる波面と観測点を描画する。
 * @param p - p5インスタンス
 */
export function drawSection(p: p5) {
  const width = SECTION_RIGHT - SECTION_LEFT;
  p.noStroke();
  p.fill(...SKY_COLOR);
  p.rect(SECTION_LEFT, SKY_TOP, width, SURFACE_Y - SKY_TOP);
  p.fill(...GROUND_COLOR);
  p.rect(SECTION_LEFT, SURFACE_Y, width, SECTION_BOTTOM - SURFACE_Y);

  // 波面は地中だけに描く
  p.push();
  const context = p.drawingContext as CanvasRenderingContext2D;
  context.beginPath();
  context.rect(SECTION_LEFT, SURFACE_Y, width, SECTION_BOTTOM - SURFACE_Y);
  context.clip();
  drawWaveFront(p, state.pSpeed, P_COLOR, "P波（縦波）", P_LABEL_OFFSET);
  drawWaveFront(p, state.sSpeed, S_COLOR, "S波（横波）", S_LABEL_OFFSET);
  p.pop();

  p.stroke(TEXT_COLOR);
  p.strokeWeight(2);
  p.line(SECTION_LEFT, SURFACE_Y, SECTION_RIGHT, SURFACE_Y);
  drawLabel(p, "地表", SECTION_LEFT + 6, SURFACE_Y - 11, { size: 13 });

  const scaleRight = SECTION_RIGHT - 12;
  const scaleLeft = scaleRight - SCALE_BAR_LENGTH * PIXELS_PER_KM;
  const scaleY = SECTION_BOTTOM - 10;
  p.stroke(TEXT_COLOR);
  p.strokeWeight(2);
  p.line(scaleLeft, scaleY, scaleRight, scaleY);
  p.line(scaleLeft, scaleY - 4, scaleLeft, scaleY + 4);
  p.line(scaleRight, scaleY - 4, scaleRight, scaleY + 4);
  drawLabel(
    p,
    `${SCALE_BAR_LENGTH} km`,
    (scaleLeft + scaleRight) / 2,
    scaleY - 10,
    { size: 13, align: p.CENTER }
  );

  const source = toCanvasPoint(HYPOCENTER);
  const half = 7;
  p.stroke(TEXT_COLOR);
  p.strokeWeight(3);
  p.line(source.x - half, source.y - half, source.x + half, source.y + half);
  p.line(source.x - half, source.y + half, source.x + half, source.y - half);
  drawLabel(p, "震源", source.x, source.y + 20, { align: p.CENTER });

  drawStations(p);
}
