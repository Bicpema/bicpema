// draw.ts は水面、波源、観測点の描画を管理するファイルです。

import type p5 from "p5";
import { drawDashedLine } from "@bicpema/lib/components/dashed-line.js";
import {
  CELL_SIZE,
  CREST_COLOR,
  MAX_DISPLACEMENT,
  OBSERVER_COLOR,
  PX_PER_CM,
  SUM_COLOR,
  TROUGH_COLOR,
  V_H,
  V_W,
  WATER_COLOR,
  WAVE1_COLOR,
  WAVE2_COLOR
} from "./constants.js";
import { calculateDisplacement, type Point } from "./physics.js";
import { state } from "./state.js";

/** 文字の大きさ（仮想座標）と、小さい画面での最小の大きさ（px） */
const TEXT_SIZE = 16;
const MIN_TEXT_SIZE_PX = 11;
/** 波源と観測点の印の直径 */
const SOURCE_SIZE = 14;
const OBSERVER_SIZE = 18;
/** 色と変位の対応を示す帯の位置と大きさ */
const LEGEND = { x: 16, y: 16, width: 150, height: 12 };

/**
 * 変位を水面の色に変換する。正の変位ほど白く、負の変位ほど暗くする。
 * @param displacement - 変位 (cm)
 * @returns RGBの各成分
 */
export function displacementToColor(
  displacement: number
): [number, number, number] {
  const ratio = Math.min(Math.abs(displacement) / MAX_DISPLACEMENT, 1);
  const target = displacement >= 0 ? CREST_COLOR : TROUGH_COLOR;
  return WATER_COLOR.map((value, i) =>
    Math.round(value + (target[i] - value) * ratio)
  ) as [number, number, number];
}

/**
 * 水面上の位置を仮想座標に変換する。
 * @param point - 位置 (cm)
 * @returns 仮想座標
 */
export function toCanvas({ x, y }: Point): Point {
  return {
    x: state.waterWidth / 2 + x * PX_PER_CM,
    y: V_H / 2 + y * PX_PER_CM
  };
}

/**
 * 仮想座標を水面上の位置に変換する。
 * @param point - 仮想座標
 * @returns 位置 (cm)
 */
export function toWater({ x, y }: Point): Point {
  return {
    x: (x - state.waterWidth / 2) / PX_PER_CM,
    y: (y - V_H / 2) / PX_PER_CM
  };
}

/** 変位から色への変換表の段階の数。毎フレームの計算を減らすため、色は先に求めておく */
const COLOR_LEVELS = 512;
const COLOR_TABLE = Array.from({ length: COLOR_LEVELS + 1 }, (_, level) =>
  displacementToColor(((level / COLOR_LEVELS) * 2 - 1) * MAX_DISPLACEMENT)
);

/**
 * 格子ごとの変位を色にして、水面を描く。
 * 1フレームに約2万回計算するため、格子ごとのオブジェクトの生成を避ける。
 * @param p - p5インスタンス
 */
function drawWater(p: p5) {
  const { settings, time, view, waterWidth } = state;
  const columns = Math.ceil(waterWidth / CELL_SIZE);
  const rows = Math.ceil(V_H / CELL_SIZE);
  if (state.waterImage?.width !== columns) {
    state.waterImage = p.createImage(columns, rows);
  }
  const image = state.waterImage;
  const amplitude1 = view === "wave2" ? 0 : settings.amplitude1;
  const amplitude2 = view === "wave1" ? 0 : settings.amplitude2;
  const cell = CELL_SIZE / PX_PER_CM;
  const origin = toWater({ x: CELL_SIZE / 2, y: CELL_SIZE / 2 });
  image.loadPixels();
  const { pixels } = image;
  let index = 0;
  for (let row = 0; row < rows; row++) {
    const y = origin.y + row * cell;
    for (let column = 0; column < columns; column++) {
      const x = origin.x + column * cell;
      const x1 = x + settings.separation / 2;
      const x2 = x - settings.separation / 2;
      const displacement =
        calculateDisplacement(
          amplitude1,
          Math.sqrt(x1 * x1 + y * y),
          time,
          settings
        ) +
        calculateDisplacement(
          amplitude2,
          Math.sqrt(x2 * x2 + y * y),
          time,
          settings
        );
      const level = Math.round(
        ((displacement / MAX_DISPLACEMENT + 1) / 2) * COLOR_LEVELS
      );
      const color = COLOR_TABLE[level];
      pixels[index++] = color[0];
      pixels[index++] = color[1];
      pixels[index++] = color[2];
      pixels[index++] = 255;
    }
  }
  image.updatePixels();
  p.image(image, 0, 0, columns * CELL_SIZE, rows * CELL_SIZE);
}

/**
 * 背景の色によらず読めるように、白い縁を付けて文字を描く。
 * @param p - p5インスタンス
 * @param label - 文字列
 * @param x - x座標
 * @param y - y座標
 * @param color - 文字の色
 */
function drawLabel(p: p5, label: string, x: number, y: number, color: string) {
  p.push();
  p.stroke(255);
  p.strokeWeight(4);
  p.fill(color);
  p.text(label, x, y);
  p.pop();
}

/**
 * 色と変位の対応を描く。
 * @param p - p5インスタンス
 * @param textSize - 文字の大きさ
 */
function drawLegend(p: p5, textSize: number) {
  const { x, y, width, height } = LEGEND;
  p.push();
  p.noStroke();
  for (let i = 0; i < width; i++) {
    const [r, g, b] = displacementToColor(
      ((i / (width - 1)) * 2 - 1) * MAX_DISPLACEMENT
    );
    p.fill(r, g, b);
    // 隣の帯との間に隙間が見えないよう、幅を少し重ねる
    p.rect(x + i, y, i === width - 1 ? 1 : 1.5, height);
  }
  p.noFill();
  p.stroke(255);
  p.strokeWeight(1);
  p.rect(x, y, width, height);
  p.pop();
  const labelY = y + height + textSize * 0.8;
  p.push();
  p.textAlign(p.LEFT, p.CENTER);
  drawLabel(p, "谷", x, labelY, SUM_COLOR);
  p.textAlign(p.RIGHT, p.CENTER);
  drawLabel(p, "山", x + width, labelY, SUM_COLOR);
  p.pop();
}

/**
 * 2つの波源と観測点、その間を結ぶ点線を描く。
 * @param p - p5インスタンス
 * @param textSize - 文字の大きさ
 */
function drawMarkers(p: p5, textSize: number) {
  const { settings, view } = state;
  const observer = toCanvas(state.observer);
  const sources = [
    { view: "wave1", side: -1, label: "波源1", color: WAVE1_COLOR },
    { view: "wave2", side: 1, label: "波源2", color: WAVE2_COLOR }
  ] as const;
  for (const source of sources) {
    // 1つの波だけを表示しているときは、もう一方の波源を描かない
    const isShown = view === "sum" || view === source.view;
    if (isShown) {
      const { x, y } = toCanvas({
        x: (source.side * settings.separation) / 2,
        y: 0
      });
      drawDashedLine(p, x, y, observer.x, observer.y, p.color(source.color), {
        dashLength: 6
      });
      p.stroke(255);
      p.strokeWeight(2);
      p.fill(source.color);
      p.circle(x, y, SOURCE_SIZE);
      drawLabel(p, source.label, x, y + textSize * 1.3, source.color);
    }
  }
  p.stroke(SUM_COLOR);
  p.strokeWeight(2);
  p.fill(OBSERVER_COLOR);
  p.circle(observer.x, observer.y, OBSERVER_SIZE);
  // 上端に近いときは、ラベルが隠れないように下に描く
  const labelSide = observer.y < textSize * 2.5 ? 1 : -1;
  drawLabel(
    p,
    "観測点",
    observer.x,
    observer.y + labelSide * textSize * 1.4,
    SUM_COLOR
  );
}

/**
 * 現在の状態を描く。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  const scale = p.width / V_W;
  const textSize = Math.max(TEXT_SIZE, MIN_TEXT_SIZE_PX / scale);
  p.push();
  p.scale(scale);
  p.background(255);
  p.textSize(textSize);
  drawWater(p);
  drawLegend(p, textSize);
  drawMarkers(p, textSize);
  p.pop();
}
