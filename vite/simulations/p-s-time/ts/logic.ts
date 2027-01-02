// logic.ts は画面全体と、地震計の波形を描画するファイルです。

import type p5 from "p5";
import {
  AXIS_COLOR,
  P_COLOR,
  PS_BAND_COLOR,
  PS_TEXT_COLOR,
  S_COLOR,
  STATION_NAMES,
  TEXT_COLOR
} from "./constants.js";
import { drawDetail } from "./detail.js";
import { drawLabel } from "./label.js";
import {
  calculateArrivalTime,
  calculateDuration,
  calculatePsTime,
  calculateSeismogram
} from "./physics.js";
import { drawSection } from "./section.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/** 左端の見出しのx座標 */
const LABEL_X = 15;
/** 波形の左端（時刻0）のx座標 */
const PLOT_LEFT = 130;
/** 波形の右端（再生を終える時刻）のx座標 */
const SEISMOGRAM_RIGHT = 750;

/** 表の見出しのy座標 */
const TABLE_HEADER_Y = 274;
/** 1つ目の観測点の波形の中心のy座標 */
const SEISMOGRAM_TOP_Y = 314;
/** 観測点ごとの波形の間隔 */
const SEISMOGRAM_PITCH = 62;
/** 波形を描く範囲の、中心からの高さ */
const SEISMOGRAM_HALF_HEIGHT = 28;
/** 変位を波形の高さに換算する倍率 */
const SEISMOGRAM_SCALE = 1.5;
/** 波形の点の間隔 (px) */
const SEISMOGRAM_STEP = 2;
/** 時刻の軸のy座標 */
const TIME_AXIS_Y = 470;
/** 時刻の目盛りの間隔 (秒) */
const TIME_TICK_STEP = 10;
/** P波到着・S波到着・P-S時間の列のx座標 */
const TABLE_COLUMNS = [795, 870, 945] as const;
/** 「P-S時間」の文字を波形の中に表示する、範囲の幅の下限 */
const PS_LABEL_MIN_WIDTH = 60;

/** 補足の文の右端のx座標 */
const NOTE_RIGHT = 980;
/** 補足の文のy座標 */
const NOTE_Y = 535;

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
 * 1つの観測点の地震計の波形と、P波・S波の到着時刻、P-S時間を描画する。
 * @param p - p5インスタンス
 * @param index - 観測点の番号
 * @param distance - 震源距離 (km)
 * @param duration - 波形の右端の時刻 (秒)
 */
function drawSeismogram(
  p: p5,
  index: number,
  distance: number,
  duration: number
) {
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
  drawLabel(p, `${distance.toFixed(1)} km`, LABEL_X, y + 11);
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
  drawLabel(p, `地震発生から ${state.time.toFixed(1)} 秒`, LABEL_X, 24, {
    size: 20
  });
  drawLabel(p, "観測点A・B・Cは、ドラッグで好きな場所に動かせます", 290, 26);
  drawSection(p);
  drawDetail(p);

  const distances = getDistances();
  const duration = calculateDuration(distances, state.sSpeed);
  drawLabel(p, "震源距離と地震計の波形", LABEL_X, TABLE_HEADER_Y);
  const headers = ["P波到着", "S波到着", "P-S時間"];
  for (const [column, header] of headers.entries()) {
    drawLabel(p, header, TABLE_COLUMNS[column], TABLE_HEADER_Y, {
      size: 13,
      align: p.CENTER
    });
  }
  for (const [index, distance] of distances.entries()) {
    drawSeismogram(p, index, distance, duration);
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
    NOTE_RIGHT,
    NOTE_Y,
    { size: 13, align: p.RIGHT }
  );
}
