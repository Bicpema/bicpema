// drawing.jsは偏光板とセロハンテープの図形描画専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import {
  STAGE_HALF_SIZE,
  SHEET_Z_OFFSET,
  BLANK_IMAGE_GRAY_LEVEL
} from "./constants.js";

/**
 * 偏光板を描画する処理。
 * @param p - p5インスタンス
 */
export function createPolarizer(
  p: p5,
  size: number,
  x: number,
  y: number,
  z: number,
  pattern: 0 | 1
) {
  p.push();
  p.translate(x, y, z);
  p.noFill();
  p.strokeWeight(0.1);
  p.stroke(0, 200);
  p.box(size, size, 0);
  if (pattern === 0) {
    for (let i = 0; i < size; i += 5) {
      p.line(-size / 2 + i, size / 2, 0, -size / 2 + i, -size / 2, 0);
    }
  } else {
    for (let i = 0; i < size; i += 5) {
      p.line(-size / 2, -size / 2 + i, 0, size / 2, -size / 2 + i, 0);
    }
  }
  p.pop();
}

/**
 * セロハンを描画する処理。
 * @param p - p5インスタンス
 */
export function createCellophane(
  p: p5,
  n: number,
  rAfter: number,
  a: number,
  angle_1: number
) {
  p.push();
  p.rotateZ((rAfter * p.PI) / 180);
  p.fill(255, 255, 255, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
  for (let i = 0; i < n; i++) {
    p.push();
    p.translate(-0, 0, -SHEET_Z_OFFSET * (i + a));
    p.box(
      2 * state.radius * p.cos(angle_1),
      2 * state.radius * p.sin(angle_1),
      0.1
    );
    p.pop();
  }
  p.pop();
}

/**
 * tape1枚目のみに色を塗る。
 * @param p - p5インスタンス
 * @param rAfter1 - セロハン1枚透過時のR
 * @param gAfter1 - セロハン1枚透過時のG
 * @param bAfter1 - セロハン1枚透過時のB
 * @param rotateInput - テープの回転角(度)
 */
export function drawTape_1(
  p: p5,
  rAfter1: number,
  gAfter1: number,
  bAfter1: number,
  rotateInput: number
) {
  state.tape_angle_get = ((rotateInput - 90) * p.PI) / 180;
  getrectPoint(p, state.tape_angle_get);
  for (let i = 0; i < state.img!.pixels.length; i += 4) {
    if (checkA(i / 4)) {
      state.img!.pixels[i + 0] = rAfter1;
      state.img!.pixels[i + 1] = gAfter1;
      state.img!.pixels[i + 2] = bAfter1;
    } else if (state.polarizerSelect!.value() === "平行ニコル配置") {
      state.img!.pixels[i + 0] = BLANK_IMAGE_GRAY_LEVEL;
      state.img!.pixels[i + 1] = BLANK_IMAGE_GRAY_LEVEL;
      state.img!.pixels[i + 2] = BLANK_IMAGE_GRAY_LEVEL;
    } else if (state.polarizerSelect!.value() === "直交ニコル配置") {
      state.img!.pixels[i + 0] = 0;
      state.img!.pixels[i + 1] = 0;
      state.img!.pixels[i + 2] = 0;
    }
  }
}

/**
 * tapeが2枚以上ある場合における，色の塗りつぶし。
 * @param p - p5インスタンス
 * @param tape_angle - 各組の回転角(度)の配列
 * @param rAftera - 生成しうる全ての色のR配列
 * @param gAftera - 生成しうる全ての色のG配列
 * @param bAftera - 生成しうる全ての色のB配列
 */
export function drawTapes(
  p: p5,
  tape_angle: number[],
  rAftera: number[],
  gAftera: number[],
  bAftera: number[]
) {
  if (!state.DrawisDead) {
    state.drawT++;
    if (state.drawCount === 0) {
      state.tape_array = new Array(state.img!.pixels.length / 4).fill("");
      state.tape_arraySum = new Array(state.img!.pixels.length / 4).fill("");
      state.drawCount++;
    }
    state.drawSize = p.floor(state.img!.height / state.colabNum);
    const startYT = (state.drawT - 1) * state.drawSize;
    const endYT = p.min(state.img!.height, startYT + state.drawSize);
    state.img!.loadPixels();
    for (let t = 0; t < state.colabNum; t++) {
      //colabNumが3の場合 t=0,1,2
      state.tape_angle_get = ((tape_angle[t] - 90) * p.PI) / 180;
      getrectPoint(p, state.tape_angle_get);

      for (
        let i = startYT * state.img!.width;
        i < endYT * state.img!.width;
        i++
      ) {
        if (checkA(i)) {
          state.tape_array[i] = "0";
        } else {
          state.tape_array[i] = "1";
        }
        state.tape_arraySum[i] += state.tape_array[i];
      }
    }

    for (
      let i = startYT * state.img!.width;
      i < endYT * state.img!.width;
      i++
    ) {
      state.zz = parseInt(state.tape_arraySum[i], 2); //"0"又は"1"からなるバイナリ数を数字化
      const index = i * 4;
      state.img!.pixels[index] = rAftera[state.zz];
      state.img!.pixels[index + 1] = gAftera[state.zz];
      state.img!.pixels[index + 2] = bAftera[state.zz];
    }
    if (state.drawT >= state.colabNum) {
      state.DrawisDead = true;
    }
    state.img!.updatePixels();
  } else {
    state.CisDead = true;
  }
}

/**
 * ある角度におけるテープの4隅の点の情報を入手する。
 * @param p - p5インスタンス
 * @param tape_angle - テープの回転角(ラジアン)
 */
function getrectPoint(p: p5, tape_angle: number) {
  p.push();
  p.translate(-STAGE_HALF_SIZE, -STAGE_HALF_SIZE);
  const sinValues = [
    p.sin(state.angle_1 + tape_angle - p.PI / 2),
    p.sin(state.angle_2 + tape_angle - p.PI / 2),
    p.sin(state.angle_3 + tape_angle - p.PI / 2),
    p.sin(state.angle_4 + tape_angle - p.PI / 2)
  ];
  const cosValues = [
    p.cos(state.angle_1 + tape_angle - p.PI / 2),
    p.cos(state.angle_2 + tape_angle - p.PI / 2),
    p.cos(state.angle_3 + tape_angle - p.PI / 2),
    p.cos(state.angle_4 + tape_angle - p.PI / 2)
  ];

  state.x1 = state.centerX + cosValues[0] * state.radius;
  state.y1 = state.centerY + sinValues[0] * state.radius;
  state.x2 = state.centerX + cosValues[1] * state.radius;
  state.y2 = state.centerY + sinValues[1] * state.radius;
  state.x3 = state.centerX + cosValues[2] * state.radius;
  state.y3 = state.centerY + sinValues[2] * state.radius;
  state.x4 = state.centerX + cosValues[3] * state.radius;
  state.y4 = state.centerY + sinValues[3] * state.radius;

  p.push();
  p.fill(255, 0, 0);
  p.pop();
  p.line(state.x1, state.y1, state.x2, state.y2);
  p.line(state.x2, state.y2, state.x3, state.y3);
  p.line(state.x3, state.y3, state.x4, state.y4);
  p.line(state.x4, state.y4, state.x1, state.y1);
  p.pop();
}

/**
 * そのピクセルが，tapeの内部にあるために変更を求められるかを判定する。
 * @param i - pixels配列のRGBA4要素単位のインデックス
 */
function checkA(i: number) {
  const x = i % state.img!.width;
  const y = (i - x) / state.img!.width;
  const P0 = { x, y };
  const P1 = { x: state.x1, y: state.y1 };
  const P2 = { x: state.x2, y: state.y2 };
  const P3 = { x: state.x3, y: state.y3 };
  const P4 = { x: state.x4, y: state.y4 };

  const c1 = crossProduct(P0, P1, P2);
  const c2 = crossProduct(P0, P2, P3);
  const c3 = crossProduct(P0, P3, P4);
  const c4 = crossProduct(P0, P4, P1);

  return (
    (c1 > 0 && c2 > 0 && c3 > 0 && c4 > 0) ||
    (c1 < 0 && c2 < 0 && c3 < 0 && c4 < 0)
  );
}

/**
 * tape内部にあることを判定する外積計算。
 */
function crossProduct(
  P: { x: number; y: number },
  A: { x: number; y: number },
  B: { x: number; y: number }
) {
  const AB = { x: B.x - A.x, y: B.y - A.y };
  const AP = { x: P.x - A.x, y: P.y - A.y };
  return AB.x * AP.y - AB.y * AP.x;
}
