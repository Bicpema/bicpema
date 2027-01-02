// draw.ts は海岸の断面図の描画をまとめるファイルです。

import type p5 from "p5";
import { drawArrow } from "@bicpema/lib/components/arrow.js";
import {
  BLOCK_HEIGHT,
  GROUND_HEIGHT,
  INCIDENT_COLOR,
  MAX_AMPLITUDE,
  MIN_BLOCK_WIDTH,
  REFLECTED_COLOR,
  SEA_LENGTH,
  SKY_HEIGHT,
  WALL_HEIGHT,
  WALL_WIDTH,
  WATER_DEPTH
} from "./constants.js";
import {
  calculateAttenuation,
  calculateDisplacement,
  calculateReflectionRatio,
  type WaveCondition
} from "./physics.js";
import { getCondition, state } from "./state.js";

/** 海面の曲線を描く間隔（px） */
const SURFACE_STEP = 3;
/** ブロック1つの大きさの上限 (m)。縦の縮尺で測る */
const MAX_BLOCK_SIZE = 2.2;
/** ブロックの上に描く泡の数（ブロックの区間1 mあたり） */
const FOAM_PER_METER = 3;

/** 断面図1つ分の表示領域と縮尺 */
export interface Section {
  /** 上端の位置（px） */
  top: number;
  /** 高さ（px） */
  height: number;
  /** 静かな海面の位置（px） */
  waterY: number;
  /** 海底の位置（px） */
  seabedY: number;
  /** 護岸の左端の位置（px） */
  wallX: number;
  /** 横の縮尺（px/m） */
  scaleX: number;
  /** 縦の縮尺（px/m）。波を見やすくするため、横とは別に決める */
  scaleY: number;
}

/**
 * 断面図の表示領域を求める。canvasを上下に2等分する。
 * @param width - canvasの幅（px）
 * @param height - canvasの高さ（px）
 * @param index - 上なら0、下なら1
 * @returns 表示領域と縮尺
 */
export function calculateSection(
  width: number,
  height: number,
  index: number
): Section {
  const sectionHeight = height / 2;
  const top = index * sectionHeight;
  const scaleX = width / (SEA_LENGTH + WALL_WIDTH);
  const scaleY = sectionHeight / (SKY_HEIGHT + WATER_DEPTH + GROUND_HEIGHT);
  const waterY = top + SKY_HEIGHT * scaleY;
  return {
    top,
    height: sectionHeight,
    waterY,
    seabedY: waterY + WATER_DEPTH * scaleY,
    wallX: SEA_LENGTH * scaleX,
    scaleX,
    scaleY
  };
}

/**
 * 消波ブロックを1つ描く。中心から4本の脚が出た形を、正面から見た図にする。
 * @param p - p5インスタンス
 * @param x - 中心のX座標
 * @param y - 中心のY座標
 * @param size - 大きさ
 * @param angle - 向き (rad)
 */
function drawBlock(p: p5, x: number, y: number, size: number, angle: number) {
  const leg = size * 0.42;
  for (const [color, weight] of [
    [95, size * 0.4],
    [175, size * 0.4 - 2]
  ]) {
    p.stroke(color);
    p.strokeWeight(Math.max(weight, 1));
    for (let i = 0; i < 3; i++) {
      const a = angle + (i * 2 * Math.PI) / 3;
      p.line(x, y, x + leg * Math.cos(a), y + leg * Math.sin(a));
    }
  }
  // 手前に向いた脚
  p.stroke(120);
  p.strokeWeight(1);
  p.fill(200);
  p.circle(x, y, size * 0.34);
}

/**
 * 護岸の前に積んだ消波ブロックを描く。
 * @param p - p5インスタンス
 * @param section - 表示領域
 * @param blockWidth - ブロックの区間の幅 (m)
 */
function drawBlocks(p: p5, section: Section, blockWidth: number) {
  const { wallX, seabedY, scaleX, scaleY } = section;
  const width = blockWidth * scaleX;
  const height = (WATER_DEPTH + BLOCK_HEIGHT) * scaleY;
  const size = Math.min(MAX_BLOCK_SIZE * scaleY, MIN_BLOCK_WIDTH * scaleX);
  const columns = Math.round(width / size);
  const rows = Math.round(height / size);
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      drawBlock(
        p,
        wallX - width + ((column + 0.5) * width) / columns,
        seabedY - ((row + 0.5) * height) / rows,
        size,
        // 隣どうしの向きを変え、積み重なって見えるようにする
        Math.PI / 2 + (row * 2 + column * 3) * 0.7
      );
    }
  }
}

/**
 * 海水と海面を描く。
 * @param p - p5インスタンス
 * @param section - 表示領域
 * @param condition - 波とブロックの条件
 */
function drawWater(p: p5, section: Section, condition: WaveCondition) {
  const { waterY, seabedY, wallX, scaleX, scaleY } = section;
  /** 海面の曲線の頂点を置く。 */
  const putSurface = () => {
    for (let x = 0; x < wallX + SURFACE_STEP; x += SURFACE_STEP) {
      const px = Math.min(x, wallX);
      const y = calculateDisplacement(px / scaleX, state.travel, condition);
      p.vertex(px, waterY - y * scaleY);
    }
  };
  p.noStroke();
  p.fill(60, 140, 210, 130);
  p.beginShape();
  p.vertex(0, seabedY);
  putSurface();
  p.vertex(wallX, seabedY);
  p.endShape(p.CLOSE);

  p.noFill();
  p.stroke(INCIDENT_COLOR);
  p.strokeWeight(2.5);
  p.beginShape();
  putSurface();
  p.endShape();
}

/**
 * ブロックの間で波が砕けてできる泡を描く。波が弱まった場所ほど少なくする。
 * @param p - p5インスタンス
 * @param section - 表示領域
 * @param condition - 波とブロックの条件
 */
function drawFoam(p: p5, section: Section, condition: WaveCondition) {
  const { waterY, scaleX, scaleY } = section;
  const { amplitude, wavelength, blockWidth } = condition;
  const count = blockWidth * FOAM_PER_METER;
  p.noStroke();
  for (let i = 0; i < count; i++) {
    const depth = ((i + 0.5) * blockWidth) / count;
    const x = SEA_LENGTH - blockWidth + depth;
    if (state.travel <= x) break;
    const strength =
      (amplitude / MAX_AMPLITUDE) * calculateAttenuation(depth, wavelength);
    const jitter = Math.sin(state.travel * 0.9 + i * 2.4);
    const y = calculateDisplacement(x, state.travel, condition);
    p.fill(255, 90 + 110 * strength);
    p.circle(
      x * scaleX,
      waterY - (y + (0.1 + 0.5 * strength) * jitter) * scaleY,
      (0.15 + 0.25 * strength) * scaleY
    );
  }
}

/**
 * 断面図の名前と、入射波・反射波の振幅を表す矢印を上端に並べる。
 * @param p - p5インスタンス
 * @param section - 表示領域
 * @param condition - 波とブロックの条件
 * @param title - 断面図の名前
 * @param fontSize - 文字の大きさ（px）
 */
function drawHeader(
  p: p5,
  { top, wallX }: Section,
  condition: WaveCondition,
  title: string,
  fontSize: number
) {
  const y = top + fontSize;
  const maxLength = wallX * 0.2;
  const length = (maxLength * condition.amplitude) / MAX_AMPLITUDE;
  const reflectedLength = length * calculateReflectionRatio(condition);
  p.noStroke();
  p.textSize(fontSize);
  p.textAlign(p.LEFT, p.CENTER);
  p.fill(30);
  p.textStyle(p.BOLD);
  p.text(title, 8, y);
  p.textStyle(p.NORMAL);
  p.fill(INCIDENT_COLOR);
  p.text("入射波", wallX * 0.28, y);
  p.fill(REFLECTED_COLOR);
  p.text("反射波", wallX * 0.64, y);
  const style = { weight: 3, headSize: 9 };
  const incidentX = wallX * 0.41;
  drawArrow(
    p,
    incidentX,
    y,
    incidentX + length,
    y,
    p.color(INCIDENT_COLOR),
    style
  );
  const reflectedX = wallX * 0.77;
  drawArrow(
    p,
    reflectedX + reflectedLength,
    y,
    reflectedX,
    y,
    p.color(REFLECTED_COLOR),
    style
  );
}

/**
 * 断面図を1つ描く。
 * @param p - p5インスタンス
 * @param section - 表示領域
 * @param hasBlocks - ブロックを置くならtrue
 */
function drawSection(p: p5, section: Section, hasBlocks: boolean) {
  const { top, height, waterY, seabedY, wallX, scaleX, scaleY } = section;
  const condition = getCondition(hasBlocks);
  const fontSize = Math.min(Math.max(p.width / 45, 12), 18);

  p.noStroke();
  p.fill(232, 244, 252);
  p.rect(0, top, p.width, height);

  if (hasBlocks) drawBlocks(p, section, condition.blockWidth);
  drawWater(p, section, condition);
  if (hasBlocks) drawFoam(p, section, condition);

  p.noStroke();
  p.fill(214, 190, 145);
  p.rect(0, seabedY, p.width, top + height - seabedY);
  p.fill(140);
  const wallTop = waterY - WALL_HEIGHT * scaleY;
  p.rect(wallX, wallTop, p.width - wallX, top + height - wallTop);

  p.textAlign(p.CENTER, p.CENTER);
  p.textSize(fontSize);
  p.fill(0);
  p.text("護岸", (wallX + p.width) / 2, waterY);
  if (hasBlocks) {
    p.textAlign(p.RIGHT, p.CENTER);
    p.fill(30);
    p.text("消波ブロック", wallX - 4, seabedY + (GROUND_HEIGHT * scaleY) / 2);
    // ブロックを置いた区間の範囲
    p.stroke(30);
    p.strokeWeight(2);
    p.line(wallX - condition.blockWidth * scaleX, seabedY, wallX, seabedY);
  }
  drawHeader(
    p,
    section,
    condition,
    hasBlocks ? "ブロックあり" : "ブロックなし",
    fontSize
  );
}

/**
 * ブロックなし・ありの断面図を上下に並べて描く。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  [false, true].forEach((hasBlocks, i) => {
    drawSection(p, calculateSection(p.width, p.height, i), hasBlocks);
  });
  p.stroke(60);
  p.strokeWeight(2);
  p.line(0, p.height / 2, p.width, p.height / 2);
}
