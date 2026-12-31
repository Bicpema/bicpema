// drawing.jsは偏光板とセロハンテープの図形描画専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import {
  STAGE_HALF_SIZE,
  SHEET_Z_OFFSET,
  BLANK_IMAGE_GRAY_LEVEL
} from "./constants.js";

/**
 * 偏光板を描画する。
 * @param p - p5インスタンス
 * @param size - 偏光板の一辺の長さ
 * @param x - 中心のx座標
 * @param y - 中心のy座標
 * @param z - 中心のz座標
 * @param pattern - 偏光方向を表す線の向き（0: 縦、1: 横）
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
 * セロハンを描画する。
 * @param p - p5インスタンス
 * @param n - セロハンの枚数
 * @param rAfter - セロハンの回転角（度）
 * @param a - 奥行き方向の配置を開始する枚数目
 * @param angle_1 - テープの幅を決める角度（ラジアン）
 */
export function createCellophane(
  p: p5,
  n: number,
  rAfter: number,
  a: number,
  angle_1: number
) {
  // noStroke()
  p.push();
  p.rotateZ((rAfter * p.PI) / 180);
  p.fill(255, 255, 255, 0); //2024.6.14 透明度を50から20へ変更 (157, 204, 224, 0)
  for (let i = 0; i < n; i++) {
    p.push();
    p.translate(-0, 0, -SHEET_Z_OFFSET * (i + a));
    p.box(
      2 * state.radius! * p.cos(angle_1),
      2 * state.radius! * p.sin(angle_1),
      0.1
    );
    p.pop();
  }
  p.pop();
}

/**
 * 1組目のテープの内部のみに色を塗り、それ以外は偏光板の配置に応じた色にする。
 * @param p - p5インスタンス
 * @param rAfter1 - テープ内部の赤成分
 * @param gAfter1 - テープ内部の緑成分
 * @param bAfter1 - テープ内部の青成分
 * @param rotateInput - テープの回転角（度）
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
 * テープが2組以上ある場合に、テープの重なり方に応じて画像を分割しながら塗りつぶす。
 * @param p - p5インスタンス
 * @param tape_angle - 各組のテープの回転角（度）
 * @param rAftera - 重なり方ごとの赤成分
 * @param gAftera - 重なり方ごとの緑成分
 * @param bAftera - 重なり方ごとの青成分
 */
export function drawTapes(
  p: p5,
  tape_angle: number[],
  rAftera: number[],
  gAftera: number[],
  bAftera: number[]
) {
  if (!state.DrawisDead) {
    state.drawT!++;
    if (state.drawCount === 0) {
      state.tape_array = new Array(state.img!.pixels.length / 4).fill("");
      state.tape_arraySum = new Array(state.img!.pixels.length / 4).fill("");
      state.drawCount++;
    }
    state.drawSize = p.floor(state.img!.height / state.colabNum!);
    const startYT = (state.drawT! - 1) * state.drawSize;
    const endYT = p.min(state.img!.height, startYT + state.drawSize);
    state.img!.loadPixels();
    for (let t = 0; t < state.colabNum!; t++) {
      //colabNumが3の場合 t=0,1,2
      state.tape_angle_get = ((tape_angle[t] - 90) * p.PI) / 180;
      getrectPoint(p, state.tape_angle_get);

      for (
        let i = startYT * state.img!.width;
        i < endYT * state.img!.width;
        i++
      ) {
        if (checkA(i)) {
          state.tape_array![i] = "0";
        } else {
          state.tape_array![i] = "1";
        }
        state.tape_arraySum![i] += state.tape_array![i];
      }
    }

    for (
      let i = startYT * state.img!.width;
      i < endYT * state.img!.width;
      i++
    ) {
      state.zz = parseInt(state.tape_arraySum![i], 2); //"0"又は"1"からなるバイナリ数を数字化
      const index = i * 4;
      state.img!.pixels[index] = rAftera[state.zz];
      state.img!.pixels[index + 1] = gAftera[state.zz];
      state.img!.pixels[index + 2] = bAftera[state.zz];
    }
    if (state.drawT! >= state.colabNum!) {
      state.DrawisDead = true;
    }
    state.img!.updatePixels();
  } else {
    state.CisDead = true;
  }
}

/**
 * ある角度におけるテープの4隅の点の座標を計算し、状態に保存する。
 * @param p - p5インスタンス
 * @param tape_angle - テープの回転角（ラジアン）
 */
export function getrectPoint(p: p5, tape_angle: number) {
  p.push();
  p.translate(-STAGE_HALF_SIZE, -STAGE_HALF_SIZE);
  const sinValues = [
    p.sin(state.angle_1! + tape_angle - p.PI / 2),
    p.sin(state.angle_2! + tape_angle - p.PI / 2),
    p.sin(state.angle_3! + tape_angle - p.PI / 2),
    p.sin(state.angle_4! + tape_angle - p.PI / 2)
  ];
  const cosValues = [
    p.cos(state.angle_1! + tape_angle - p.PI / 2),
    p.cos(state.angle_2! + tape_angle - p.PI / 2),
    p.cos(state.angle_3! + tape_angle - p.PI / 2),
    p.cos(state.angle_4! + tape_angle - p.PI / 2)
  ];

  state.x1 = state.centerX! + cosValues[0] * state.radius!;
  state.y1 = state.centerY! + sinValues[0] * state.radius!;
  state.x2 = state.centerX! + cosValues[1] * state.radius!;
  state.y2 = state.centerY! + sinValues[1] * state.radius!;
  state.x3 = state.centerX! + cosValues[2] * state.radius!;
  state.y3 = state.centerY! + sinValues[2] * state.radius!;
  state.x4 = state.centerX! + cosValues[3] * state.radius!;
  state.y4 = state.centerY! + sinValues[3] * state.radius!;

  p.push();
  p.fill(255, 0, 0);
  //ellipse(x1, y1, 10, 10);
  //ellipse(x2, y2, 10, 10);
  //ellipse(x3, y3, 10, 10);
  //ellipse(x4, y4, 10, 10);
  p.pop();
  p.line(state.x1, state.y1, state.x2, state.y2);
  p.line(state.x2, state.y2, state.x3, state.y3);
  p.line(state.x3, state.y3, state.x4, state.y4);
  p.line(state.x4, state.y4, state.x1, state.y1);
  p.pop();
}

/**
 * そのピクセルがテープの内部にあるかを判定する。
 * @param i - ピクセルの番号
 * @returns テープの内部にある場合は `true`
 */
export function checkA(i: number) {
  const x = i % state.img!.width;
  const y = (i - x) / state.img!.width;
  const P0 = { x, y };
  const P1 = { x: state.x1!, y: state.y1! };
  const P2 = { x: state.x2!, y: state.y2! };
  const P3 = { x: state.x3!, y: state.y3! };
  const P4 = { x: state.x4!, y: state.y4! };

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
 * テープの内部にあることを判定するための外積を計算する。
 * @param P - 判定する点
 * @param A - 辺の始点
 * @param B - 辺の終点
 * @returns ベクトルABとAPの外積
 */
export function crossProduct(
  P: { x: number; y: number },
  A: { x: number; y: number },
  B: { x: number; y: number }
) {
  const AB = { x: B.x - A.x, y: B.y - A.y };
  const AP = { x: P.x - A.x, y: P.y - A.y };
  return AB.x * AP.y - AB.y * AP.x;
}

/**
 * セロハンの組数分の矩形を固定色で描画する。
 * @param p - p5インスタンス
 */
export function colorRect(p: p5) {
  for (let i = 0; i < state.colabNum!; i++) {
    const size = 50;
    const r = 50; //rAfterak[i]
    const g = 40; // gAfterak[i]
    const b = 0; //bAfterak[i]
    p.push();
    p.fill(r, g, b);
    p.rect(150 + i * size, 150, size, (size / 3) * 2);
    p.pop();
  }
}
