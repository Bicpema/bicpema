// water-solid.ts は、水流モデルの立体をWEBGLのcanvasに描画するファイルです。

import type p5 from "p5";
import {
  PUMP_COLOR,
  RESISTOR_COLOR,
  TROUGH_COLOR,
  WATER_COLOR
} from "./constants.js";
import { state } from "./state.js";
import { projectPoint, type Point3 } from "./view.js";
import {
  BASE_Y,
  type Channel,
  forEachDrop,
  LIFT_Z,
  SCENE,
  LIFT_X
} from "./water-model.js";

/** 回転の中心（水流モデルの座標） */
const CENTER: Point3 = { x: 300, y: 215, z: 50 };
/** 回転の中心を表示する位置（領域の左上から） */
const CENTER_ON_SCREEN = { x: SCENE.width / 2, y: 225 };
/** 水の厚さ */
const WATER_THICKNESS = 6;
/** 水路の底の厚さ */
const TROUGH_THICKNESS = 14;
/** 水路の縁の幅 */
const RIM = 7;
/** 水路の縁から水面までの高さ */
const WATER_RISE = 1.5;
/** 水の粒の半径 */
const DROP_RADIUS = 3.2;
/** 水路を支える脚の太さ */
const LEG_SIZE = 8;

/**
 * 3Dの点が見える位置を求める。
 * @param point - 水流モデルの座標
 * @returns 水流モデルを描く領域の左上からの位置
 */
export function toScreen({ x, y, z }: Point3): { x: number; y: number } {
  const projected = projectPoint(
    { x: x - CENTER.x, y: y - CENTER.y, z: z - CENTER.z },
    state.view
  );
  return {
    x: projected.x + CENTER_ON_SCREEN.x,
    y: projected.y + CENTER_ON_SCREEN.y
  };
}

/**
 * 水路と同じ水平な水路が隣にあるか（角をつなぐために延ばすか）を求める。
 * @param channel - 水路
 * @param neighbor - 隣の水路。分岐点ではundefined
 * @returns 延ばすならtrue
 */
function isCorner(channel: Channel, neighbor: Channel | undefined): boolean {
  if (channel.from.y !== channel.to.y) return false;
  return !neighbor || neighbor.from.y === neighbor.to.y;
}

/**
 * 水路に沿う直方体を描画する。
 * @param p - p5インスタンス
 * @param channels - 水路
 * @param index - 描く水路の番号
 * @param width - 直方体の幅
 * @param thickness - 直方体の厚さ
 * @param depth - 水面から直方体の上面までの深さ
 */
function drawBeam(
  p: p5,
  channels: Channel[],
  index: number,
  width: number,
  thickness: number,
  depth: number
): void {
  const channel = channels[index];
  const { from, to } = channel;
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dz = to.z - from.z;
  const horizontal = Math.hypot(dx, dz);
  const length = Math.hypot(horizontal, dy);
  if (length === 0) return;
  const before = isCorner(channel, channels[index - 1]) ? width / 2 : 0;
  let after = isCorner(channel, channels[index + 1]) ? width / 2 : 0;
  // くみ上げる管は、上の水路の水面から突き出ないよう手前で止める
  if (horizontal === 0) after = -TROUGH_THICKNESS / 2;

  p.push();
  p.translate((from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  // くみ上げる水は、水面を手前に向ける
  p.rotateY(horizontal === 0 ? Math.PI / 2 : -Math.atan2(dz, dx));
  p.rotateZ(Math.atan2(dy, horizontal));
  p.translate((after - before) / 2, depth + thickness / 2, 0);
  p.box(length + before + after, thickness, width);
  p.pop();
}

/**
 * 高い位置の水路を、地面から支える脚を描画する。
 * @param p - p5インスタンス
 * @param x - X座標
 * @param z - Z座標
 * @param surfaceY - 水面の高さ
 */
function drawLeg(p: p5, x: number, z: number, surfaceY: number): void {
  const top = surfaceY + WATER_RISE + TROUGH_THICKNESS;
  const bottom = BASE_Y + WATER_RISE + TROUGH_THICKNESS;
  if (bottom <= top) return;
  p.push();
  p.translate(x, (top + bottom) / 2, z);
  p.box(LEG_SIZE, bottom - top, LEG_SIZE);
  p.pop();
}

/**
 * 水路と脚を描画する。抵抗を表す細い水路は、色を変えて区別する。
 * @param p - p5インスタンス
 */
function drawTroughs(p: p5): void {
  const { streams, slopes } = state.water;
  for (const { channels } of streams) {
    channels.forEach((channel, i) => {
      const isResistor = slopes.includes(channel);
      const [red, green, blue] = isResistor ? RESISTOR_COLOR : TROUGH_COLOR;
      p.fill(red, green, blue);
      drawBeam(
        p,
        channels,
        i,
        channel.width + RIM * 2,
        TROUGH_THICKNESS,
        WATER_RISE
      );
    });
  }
  p.fill(...TROUGH_COLOR);
  slopes.forEach(({ from, to }, i) => {
    drawLeg(p, from.x - LEG_SIZE, from.z, from.y);
    if (i < slopes.length - 1) drawLeg(p, to.x + LEG_SIZE, to.z, to.y);
  });
}

/**
 * 水を描画する。
 * @param p - p5インスタンス
 */
function drawWater(p: p5): void {
  p.fill(...WATER_COLOR);
  for (const { channels } of state.water.streams) {
    channels.forEach(({ width }, i) => {
      drawBeam(p, channels, i, width, WATER_THICKNESS, 0);
    });
  }
}

/**
 * 流れを示す水の粒を、陰影を付けずに描画する。以降の描画には照明が当たらない。
 * @param p - p5インスタンス
 */
function drawDrops(p: p5): void {
  p.noLights();
  p.fill(255);
  state.water.streams.forEach((stream, i) => {
    forEachDrop(stream, state.flowedAreas[i], (x, y, z, width) => {
      p.push();
      p.translate(x, y, z);
      p.sphere(Math.min(DROP_RADIUS, width * 0.35), 8, 6);
      p.pop();
    });
  });
}

/**
 * 水をくみ上げる管の下に、電源にあたるポンプを描画する。羽根は電流に応じて回る。
 * @param p - p5インスタンス
 */
function drawPump(p: p5): void {
  p.push();
  p.translate(LIFT_X, BASE_Y - 4, LIFT_Z + 8);
  p.rotateX(Math.PI / 2);
  p.fill(...PUMP_COLOR);
  p.cylinder(24, 14, 24, 1);
  p.translate(0, 9, 0);
  p.rotateY(state.flowedAreas[0] / 2000);
  p.fill(255);
  for (let i = 0; i < 2; i++) {
    p.box(36, 5, 6);
    p.rotateY(Math.PI / 2);
  }
  p.pop();
}

/**
 * 水流モデルの立体を描画する。
 * @param p - p5インスタンス
 */
export function drawWaterSolid(p: p5): void {
  const { scale, offsetX, offsetY, water } = state.layout;
  const { pitch, yaw } = state.view;
  p.push();
  p.ambientLight(150);
  p.directionalLight(120, 120, 120, 0.4, 1, -0.7);
  p.noStroke();
  // WEBGLの原点はcanvasの中央にある
  p.translate(
    offsetX + (water.x + CENTER_ON_SCREEN.x) * scale - p.width / 2,
    offsetY + (water.y + CENTER_ON_SCREEN.y) * scale - p.height / 2
  );
  p.scale(scale);
  p.rotateX(-pitch);
  p.rotateY(yaw);
  p.translate(-CENTER.x, -CENTER.y, -CENTER.z);
  drawTroughs(p);
  drawWater(p);
  drawPump(p);
  drawDrops(p);
  p.pop();
}
