// detail.ts は選んだ観測点付近の粒子を拡大し、縦波と横波の違いを描画するファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  AXIS_COLOR,
  P_COLOR,
  S_COLOR,
  STATION_NAMES,
  TEXT_COLOR
} from "./constants.js";
import { drawLabel } from "./label.js";
import {
  calculatePDisplacement,
  calculatePStrain,
  calculateSDisplacement
} from "./physics.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/** 左端のx座標 */
const LEFT = 650;
/** 右端のx座標 */
const RIGHT = 982;
/** 中心のx座標 */
const CENTER_X = (LEFT + RIGHT) / 2;
/** 見出しのy座標。右上の設定ボタンを避ける */
const TITLE_Y = 104;
/** P波の図の上端のy座標 */
const P_TOP = 133;
/** P波の図の高さ */
const P_HEIGHT = 48;
/** P波の粒子の中心のy座標 */
const P_CENTER_Y = 151;
/** 「密」「疎」の文字のy座標 */
const DENSITY_LABEL_Y = 173;
/** S波の図の上端のy座標 */
const S_TOP = 202;
/** S波の図の高さ */
const S_HEIGHT = 59;
/** S波の粒子の中心のy座標 */
const S_CENTER_Y = S_TOP + S_HEIGHT / 2;

/** 振動の向きを示す矢印のx座標 */
const GUIDE_X = LEFT + 125;

/** 粒子の間隔 */
const PARTICLE_SPACING = 11;
/** 中心から左右に並べる粒子の列の数 */
const PARTICLE_COLUMNS = 13;
/** 粒子の行の、中心からの位置 */
const PARTICLE_ROWS = [-10, 0, 10];
/** 粒子の直径 */
const PARTICLE_SIZE = 4;
/** 目印の粒子の直径 */
const MARKER_SIZE = 9;
/** 1 kmあたりの長さ (px) */
const PIXELS_PER_KM = 10;
/** P波の変位の倍率。粒子の密な所とまばらな所を見分けやすくする */
const P_DISPLACEMENT_SCALE = 2.6;
/** 「密」「疎」を表示する、粒子の間隔の変化の割合の下限 */
const DENSITY_LABEL_THRESHOLD = 0.2;
/** 「密」「疎」の位置を探す間隔 (px) */
const DENSITY_SEARCH_STEP = 2;

/** 粒子の変位 (px) */
interface Displacement {
  /** 波の進む向きの変位 */
  x: number;
  /** 波の進む向きに垂直な変位（上向きが正） */
  y: number;
}

/**
 * 拡大図の中の位置に対応する震源距離を返す。
 * @param offset - 中心からの横方向の位置 (px)
 * @returns 震源距離 (km)。震源より手前になる場合は0
 */
function toDistance(offset: number) {
  const distance = getDistances()[state.selectedIndex];
  return Math.max(distance + offset / PIXELS_PER_KM, 0);
}

/**
 * 両側に頭のある矢印を描画する。
 * @param p - p5インスタンス
 * @param x - 中心のx座標
 * @param y - 中心のy座標
 * @param dx - 中心から矢印の先までの、横方向の長さ
 * @param dy - 中心から矢印の先までの、縦方向の長さ
 * @param color - 色
 */
function drawDoubleArrow(
  p: p5,
  x: number,
  y: number,
  dx: number,
  dy: number,
  color: p5.Color
) {
  const style = { weight: 2, headSize: 6 };
  drawArrow(p, x, y, x + dx, y + dy, color, style);
  drawArrow(p, x, y, x - dx, y - dy, color, style);
}

/**
 * 図の枠と、振動の向きが分かる目印の粒子を含む粒子の並びを描画する。
 * @param p - p5インスタンス
 * @param top - 枠の上端のy座標
 * @param height - 枠の高さ
 * @param centerY - 粒子の中心のy座標
 * @param color - 目印の粒子の色
 * @param getDisplacement - 中心からの横方向の位置 (px) から変位を求める関数
 */
function drawParticles(
  p: p5,
  top: number,
  height: number,
  centerY: number,
  color: readonly [number, number, number],
  getDisplacement: (offset: number) => Displacement
) {
  p.stroke(AXIS_COLOR);
  p.strokeWeight(1);
  p.fill(255);
  p.rect(LEFT, top, RIGHT - LEFT, height);

  p.noStroke();
  p.fill(150);
  for (let column = -PARTICLE_COLUMNS; column <= PARTICLE_COLUMNS; column++) {
    const offset = column * PARTICLE_SPACING;
    const { x, y } = getDisplacement(offset);
    for (const row of PARTICLE_ROWS) {
      // 中央の粒子は、目印として最後に手前へ描く。canvasのy軸は下向きのため、yの符号を反転する
      if (column !== 0 || row !== 0) {
        p.circle(CENTER_X + offset + x, centerY + row - y, PARTICLE_SIZE);
      }
    }
  }
  const marker = getDisplacement(0);
  p.stroke(255);
  p.strokeWeight(1);
  p.fill(...color);
  p.circle(CENTER_X + marker.x, centerY - marker.y, MARKER_SIZE);
}

/**
 * P波の粒子が最も密な所と、最もまばらな所に文字を添える。
 * @param p - p5インスタンス
 */
function drawDensityLabels(p: p5) {
  const limit = PARTICLE_COLUMNS * PARTICLE_SPACING;
  let dense = { offset: 0, strain: 0 };
  let sparse = { offset: 0, strain: 0 };
  for (let offset = -limit; offset <= limit; offset += DENSITY_SEARCH_STEP) {
    const strain =
      (calculatePStrain(toDistance(offset), state.time, state.pSpeed) *
        P_DISPLACEMENT_SCALE) /
      PIXELS_PER_KM;
    if (strain < dense.strain) dense = { offset, strain };
    if (strain > sparse.strain) sparse = { offset, strain };
  }
  for (const [text, { offset, strain }] of [
    ["密", dense],
    ["疎", sparse]
  ] as const) {
    if (Math.abs(strain) >= DENSITY_LABEL_THRESHOLD) {
      drawLabel(p, text, CENTER_X + offset, DENSITY_LABEL_Y, {
        size: 13,
        color: P_COLOR,
        align: p.CENTER
      });
    }
  }
}

/**
 * 図の見出しとして、波の名前と説明を描画する。
 * @param p - p5インスタンス
 * @param y - 中心のy座標
 * @param color - 色
 * @param name - 波の名前
 * @param description - 振動の向きの説明
 */
function drawHeading(
  p: p5,
  y: number,
  color: readonly [number, number, number],
  name: string,
  description: string
) {
  drawLabel(p, name, LEFT, y, { size: 15, color });
  drawLabel(p, description, RIGHT, y, { size: 13, color, align: p.RIGHT });
}

/**
 * 選択した観測点付近の粒子を拡大し、P波（縦波）とS波（横波）を並べて描画する。
 * 波の進む向きを右にそろえ、P波は横、S波は縦の振動として見せる。
 * @param p - p5インスタンス
 */
export function drawDetail(p: p5) {
  const arrowColor = p.color(TEXT_COLOR);
  drawLabel(
    p,
    `観測点${STATION_NAMES[state.selectedIndex]}付近の粒子`,
    LEFT,
    TITLE_Y,
    { size: 14 }
  );
  drawLabel(p, "波の進む向き", RIGHT - 32, TITLE_Y, {
    size: 12,
    align: p.RIGHT
  });
  drawArrow(p, RIGHT - 28, TITLE_Y, RIGHT, TITLE_Y, arrowColor, {
    weight: 2,
    headSize: 7
  });

  drawHeading(p, P_TOP - 10, P_COLOR, "P波（縦波）", "進む向きに平行に振動");
  drawParticles(p, P_TOP, P_HEIGHT, P_CENTER_Y, P_COLOR, (offset) => ({
    x:
      calculatePDisplacement(toDistance(offset), state.time, state.pSpeed) *
      P_DISPLACEMENT_SCALE,
    y: 0
  }));
  drawDensityLabels(p);

  drawHeading(p, S_TOP - 10, S_COLOR, "S波（横波）", "進む向きに垂直に振動");
  drawParticles(p, S_TOP, S_HEIGHT, S_CENTER_Y, S_COLOR, (offset) => ({
    x: 0,
    y: calculateSDisplacement(toDistance(offset), state.time, state.sSpeed)
  }));

  // 振動の向きを示す矢印
  drawDoubleArrow(p, GUIDE_X, P_TOP - 10, 14, 0, p.color(...P_COLOR));
  drawDoubleArrow(p, GUIDE_X, S_TOP - 11, 0, 9, p.color(...S_COLOR));
}
