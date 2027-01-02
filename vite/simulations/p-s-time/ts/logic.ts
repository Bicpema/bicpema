// logic.ts は断面と地震計の波形を描画するファイルです。

import type p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import {
  AXIS_COLOR,
  INPUT_RANGES,
  P_COLOR,
  PS_BAND_COLOR,
  PS_TEXT_COLOR,
  S_COLOR,
  STATION_NAMES,
  TEXT_COLOR
} from "./constants.js";
import {
  calculateArrivalTime,
  calculateDuration,
  calculatePDisplacement,
  calculatePsTime,
  calculateSDisplacement,
  calculateSeismogram
} from "./physics.js";
import { state } from "./state.js";

/** 左端の見出しのx座標 */
const LABEL_X = 15;
/** 断面と波形の左端（震源・時刻0）のx座標 */
const PLOT_LEFT = 130;
/** 断面の右端（震源距離の最大値）のx座標 */
const SECTION_RIGHT = 960;
/** 波形の右端（再生を終える時刻）のx座標 */
const SEISMOGRAM_RIGHT = 750;

/** 観測点の三角形の下端のy座標 */
const STATION_Y = 92;
/** 観測点の三角形の大きさ */
const STATION_SIZE = 14;
/** 名前が重ならないように、観測点の名前をずらす間隔 (px) */
const STATION_LABEL_OFFSET = 16;
/** P波の粒子の中心のy座標 */
const P_LANE_Y = 122;
/** S波の粒子の中心のy座標 */
const S_LANE_Y = 187;
/** 粒子の列の間隔 */
const PARTICLE_SPACING_X = 8;
/** 粒子の行の、中心からの位置 */
const PARTICLE_ROWS = [-15, -5, 5, 15];
/** 粒子の直径 */
const PARTICLE_SIZE = 4;
/** 波の先端を示す線の、中心からの長さ */
const WAVE_FRONT_HALF_LENGTH = 29;
/** 震源距離の軸のy座標 */
const DISTANCE_AXIS_Y = 224;
/** 震源距離の目盛りの間隔 (km) */
const DISTANCE_TICK_STEP = 50;

/** 表の見出しのy座標 */
const TABLE_HEADER_Y = 262;
/** 1つ目の観測点の波形の中心のy座標 */
const SEISMOGRAM_TOP_Y = 303;
/** 観測点ごとの波形の間隔 */
const SEISMOGRAM_PITCH = 64;
/** 波形を描く範囲の、中心からの高さ */
const SEISMOGRAM_HALF_HEIGHT = 29;
/** 変位を波形の高さに換算する倍率 */
const SEISMOGRAM_SCALE = 1.5;
/** 波形の点の間隔 (px) */
const SEISMOGRAM_STEP = 2;
/** 時刻の軸のy座標 */
const TIME_AXIS_Y = 466;
/** 時刻の目盛りの間隔 (秒) */
const TIME_TICK_STEP = 10;
/** P波到着・S波到着・P-S時間の列のx座標 */
const TABLE_COLUMNS = [795, 870, 945] as const;
/** 「P-S時間」の文字を波形の中に表示する、範囲の幅の下限 */
const PS_LABEL_MIN_WIDTH = 60;

/** 補足の文のy座標 */
const NOTE_Y = 535;

/**
 * 震源距離を断面のx座標に変換する。
 * @param distance - 震源距離 (km)
 * @returns x座標
 */
function distanceToX(distance: number) {
  return (
    PLOT_LEFT +
    (distance / INPUT_RANGES.distance.max) * (SECTION_RIGHT - PLOT_LEFT)
  );
}

/**
 * 文字を描画する。
 * @param p - p5インスタンス
 * @param text - 文字
 * @param x - x座標
 * @param y - 中心のy座標
 * @param style - 文字の見た目
 * - `size`: 大きさ（省略時: 14）
 * - `color`: 色（省略時: 黒）
 * - `align`: 水平方向の揃え（省略時: 左揃え）
 */
function drawLabel(
  p: p5,
  text: string,
  x: number,
  y: number,
  {
    size = 14,
    color = [TEXT_COLOR, TEXT_COLOR, TEXT_COLOR],
    align = p.LEFT
  }: {
    size?: number;
    color?: readonly [number, number, number];
    align?: typeof p.LEFT | typeof p.CENTER | typeof p.RIGHT;
  } = {}
) {
  p.noStroke();
  p.fill(...color);
  p.textSize(size);
  p.textAlign(align, p.CENTER);
  p.text(text, x, y);
}

/**
 * 目盛り付きの横軸を描画する。
 * @param p - p5インスタンス
 * @param y - 軸のy座標
 * @param right - 軸の右端のx座標
 * @param max - 右端の値
 * @param step - 目盛りの間隔
 */
function drawScale(p: p5, y: number, right: number, max: number, step: number) {
  p.stroke(AXIS_COLOR);
  p.strokeWeight(1);
  p.line(PLOT_LEFT, y, right, y);
  for (let value = 0; value <= max; value += step) {
    const x = PLOT_LEFT + (value / max) * (right - PLOT_LEFT);
    p.stroke(AXIS_COLOR);
    p.line(x, y, x, y + 5);
    drawLabel(p, String(value), x, y + 15, { size: 13, align: p.CENTER });
  }
}

/**
 * 波の先端の位置に線を描画する。断面の範囲を出た後は描画しない。
 * @param p - p5インスタンス
 * @param speed - 波の速さ (km/s)
 * @param y - 粒子の中心のy座標
 * @param color - 線の色
 */
function drawWaveFront(
  p: p5,
  speed: number,
  y: number,
  color: readonly [number, number, number]
) {
  const distance = speed * state.time;
  if (distance === 0 || distance > INPUT_RANGES.distance.max) return;
  const x = distanceToX(distance);
  p.stroke(...color);
  p.strokeWeight(2);
  p.line(x, y - WAVE_FRONT_HALF_LENGTH, x, y + WAVE_FRONT_HALF_LENGTH);
}

/**
 * P波とS波による粒子の振動を描画する。
 * P波は進行方向（横）に、S波は進行方向に垂直（縦）に振動する。
 * @param p - p5インスタンス
 */
function drawParticles(p: p5) {
  const distancePerPixel =
    INPUT_RANGES.distance.max / (SECTION_RIGHT - PLOT_LEFT);
  p.noStroke();
  for (let x = PLOT_LEFT; x <= SECTION_RIGHT; x += PARTICLE_SPACING_X) {
    const distance = (x - PLOT_LEFT) * distancePerPixel;
    const dx = calculatePDisplacement(distance, state.time, state.pSpeed);
    const dy = calculateSDisplacement(distance, state.time, state.sSpeed);
    for (const row of PARTICLE_ROWS) {
      p.fill(...P_COLOR);
      p.circle(x + dx, P_LANE_Y + row, PARTICLE_SIZE);
      p.fill(...S_COLOR);
      // canvasのy軸は下向きのため、符号を反転する
      p.circle(x, S_LANE_Y + row - dy, PARTICLE_SIZE);
    }
  }
}

/**
 * 観測点の位置を示す三角形と名前を描画する。近い観測点の名前は縦にずらす。
 * @param p - p5インスタンス
 */
function drawStations(p: p5) {
  for (const [index, distance] of state.distances.entries()) {
    const x = distanceToX(distance);
    const level = state.distances
      .slice(0, index)
      .filter(
        (other) => Math.abs(distanceToX(other) - x) < STATION_LABEL_OFFSET
      ).length;
    drawDashedLine(p, x, STATION_Y, x, DISTANCE_AXIS_Y, p.color(AXIS_COLOR), {
      weight: 1
    });
    p.noStroke();
    p.fill(TEXT_COLOR);
    p.triangle(
      x - STATION_SIZE / 2,
      STATION_Y - STATION_SIZE,
      x + STATION_SIZE / 2,
      STATION_Y - STATION_SIZE,
      x,
      STATION_Y
    );
    drawLabel(
      p,
      STATION_NAMES[index],
      x,
      STATION_Y - STATION_SIZE - 10 - level * STATION_LABEL_OFFSET,
      { size: 16, align: p.CENTER }
    );
  }
}

/**
 * 震源から観測点までの断面を描画する。
 * @param p - p5インスタンス
 */
function drawSection(p: p5) {
  drawLabel(p, `地震発生から ${state.time.toFixed(1)} 秒`, LABEL_X, 24, {
    size: 20
  });
  drawLabel(p, "P波（縦波）", LABEL_X, P_LANE_Y - 8, { color: P_COLOR });
  drawLabel(p, "進行方向に振動", LABEL_X, P_LANE_Y + 10, { size: 12 });
  drawLabel(p, "S波（横波）", LABEL_X, S_LANE_Y - 8, { color: S_COLOR });
  drawLabel(p, "垂直な方向に振動", LABEL_X, S_LANE_Y + 10, { size: 12 });
  drawLabel(p, "震源距離 (km)", LABEL_X, DISTANCE_AXIS_Y + 15, { size: 13 });
  drawLabel(p, "震源", PLOT_LEFT, STATION_Y - STATION_SIZE - 10, {
    align: p.CENTER
  });
  p.stroke(TEXT_COLOR);
  p.strokeWeight(3);
  const half = STATION_SIZE / 2;
  const sourceY = STATION_Y - half;
  p.line(PLOT_LEFT - half, sourceY - half, PLOT_LEFT + half, sourceY + half);
  p.line(PLOT_LEFT - half, sourceY + half, PLOT_LEFT + half, sourceY - half);

  drawScale(
    p,
    DISTANCE_AXIS_Y,
    SECTION_RIGHT,
    INPUT_RANGES.distance.max,
    DISTANCE_TICK_STEP
  );
  drawStations(p);
  drawParticles(p);
  drawWaveFront(p, state.pSpeed, P_LANE_Y, P_COLOR);
  drawWaveFront(p, state.sSpeed, S_LANE_Y, S_COLOR);
}

/**
 * 1つの観測点の地震計の波形と、P波・S波の到着時刻、P-S時間を描画する。
 * @param p - p5インスタンス
 * @param index - 観測点の番号
 * @param duration - 波形の右端の時刻 (秒)
 */
function drawSeismogram(p: p5, index: number, duration: number) {
  const distance = state.distances[index];
  const y = SEISMOGRAM_TOP_Y + index * SEISMOGRAM_PITCH;
  const top = y - SEISMOGRAM_HALF_HEIGHT;
  const bottom = y + SEISMOGRAM_HALF_HEIGHT;
  const pixelsPerSecond = (SEISMOGRAM_RIGHT - PLOT_LEFT) / duration;
  const pArrival = calculateArrivalTime(distance, state.pSpeed);
  const sArrival = calculateArrivalTime(distance, state.sSpeed);
  const hasP = state.time >= pArrival;
  const hasS = state.time >= sArrival;
  const pX = PLOT_LEFT + pArrival * pixelsPerSecond;
  const sX = PLOT_LEFT + sArrival * pixelsPerSecond;
  const nowX = PLOT_LEFT + Math.min(state.time, duration) * pixelsPerSecond;

  // P波が到着してからS波が到着するまでの範囲
  if (hasP) {
    p.noStroke();
    p.fill(...PS_BAND_COLOR);
    p.rect(pX, top, Math.min(nowX, sX) - pX, bottom - top);
  }

  p.stroke(AXIS_COLOR, AXIS_COLOR, AXIS_COLOR, 120);
  p.strokeWeight(1);
  p.line(PLOT_LEFT, y, SEISMOGRAM_RIGHT, y);

  p.noFill();
  p.stroke(TEXT_COLOR);
  p.strokeWeight(1.5);
  p.beginShape();
  for (let x = PLOT_LEFT; x <= nowX; x += SEISMOGRAM_STEP) {
    const time = (x - PLOT_LEFT) / pixelsPerSecond;
    p.vertex(
      x,
      y - calculateSeismogram(distance, time, state) * SEISMOGRAM_SCALE
    );
  }
  p.endShape();

  p.strokeWeight(2);
  if (hasP) {
    p.stroke(...P_COLOR);
    p.line(pX, top, pX, bottom);
    drawLabel(p, "P", pX - 5, bottom - 8, { color: P_COLOR, align: p.RIGHT });
  }
  if (hasS) {
    p.stroke(...S_COLOR);
    p.strokeWeight(2);
    p.line(sX, top, sX, bottom);
    drawLabel(p, "S", sX + 5, bottom - 8, { color: S_COLOR });
    if (sX - pX >= PS_LABEL_MIN_WIDTH) {
      drawLabel(p, "P-S時間", (pX + sX) / 2, top + 8, {
        size: 12,
        color: PS_TEXT_COLOR,
        align: p.CENTER
      });
    }
  }

  drawLabel(p, `観測点${STATION_NAMES[index]}`, LABEL_X, y - 9, { size: 16 });
  drawLabel(p, `${distance} km`, LABEL_X, y + 11);
  const values = [
    { shown: hasP, value: pArrival, color: P_COLOR },
    { shown: hasS, value: sArrival, color: S_COLOR },
    {
      shown: hasS,
      value: calculatePsTime(distance, state),
      color: PS_TEXT_COLOR
    }
  ];
  for (const [column, { shown, value, color }] of values.entries()) {
    drawLabel(p, shown ? value.toFixed(1) : "−", TABLE_COLUMNS[column], y, {
      size: 18,
      color,
      align: p.CENTER
    });
  }
}

/**
 * 現在の時刻の断面と、各観測点の地震計の波形を描画する。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  drawSection(p);

  const duration = calculateDuration(state.distances, state.sSpeed);
  drawLabel(p, "地震計の波形", LABEL_X, TABLE_HEADER_Y);
  const headers = ["P波到着", "S波到着", "P-S時間"];
  for (const [column, header] of headers.entries()) {
    drawLabel(p, header, TABLE_COLUMNS[column], TABLE_HEADER_Y, {
      size: 13,
      align: p.CENTER
    });
  }
  for (const index of state.distances.keys()) {
    drawSeismogram(p, index, duration);
  }
  drawScale(p, TIME_AXIS_Y, SEISMOGRAM_RIGHT, duration, TIME_TICK_STEP);
  drawLabel(p, "時間 (秒)", LABEL_X, TIME_AXIS_Y + 15, { size: 13 });
  drawLabel(p, "（単位: 秒）", TABLE_COLUMNS[1], TIME_AXIS_Y + 15, {
    size: 13,
    align: p.CENTER
  });
  drawLabel(
    p,
    "※粒子の振動と波形は、実際より大きく表した模式図です。",
    SECTION_RIGHT + 20,
    NOTE_Y,
    { size: 13, align: p.RIGHT }
  );
}
