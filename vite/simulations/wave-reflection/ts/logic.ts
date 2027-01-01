import type p5 from "p5";
import { drawGrid } from "@bicpema/lib/components/grid.js";
import { CoordinateSystem } from "@bicpema/lib/components/coordinate-system.js";
import { state } from "./state.js";
import {
  computeIncidentDisplacement,
  computeReflectedDisplacement,
  computeCombinedDisplacement,
  computeWaveFront
} from "./physics.js";

/** 入射波を表す色（青） */
const INCIDENT_COLOR = [0, 0, 255] as const;
/** 反射波を表す色（赤） */
const REFLECTED_COLOR = [255, 0, 0] as const;
/** 合成波を表す色（緑） */
const COMBINED_COLOR = [0, 160, 0] as const;
/** 未到達区間の波を示す破線パターン */
const DASH_PATTERN = [6, 6];

/**
 * グリッド・反射壁・入射波・反射波・合成波を描画し、再生中は時間と波の先端位置を進める。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  drawBackgroundGrid(p);
  drawReflectWall(p);
  p.noFill();

  // 入射波（青）- 壁より左の実線部分
  p.stroke(...INCIDENT_COLOR);
  p.strokeWeight(2);
  p.beginShape();
  for (let x = 0; x < p.width; x++) {
    if (x <= p.min(state.front, state.reflectX)) {
      const y = computeIncidentDisplacement(
        state.A,
        state.k,
        x,
        state.omega,
        state.t
      );
      p.vertex(x, p.height / 2 + y);
    }
  }
  p.endShape();

  // 入射波（壁より右・点線）
  p.stroke(...INCIDENT_COLOR);
  (p.drawingContext as CanvasRenderingContext2D).setLineDash(DASH_PATTERN);
  p.beginShape();
  for (let x = 0; x < p.width; x++) {
    if (x >= state.reflectX && x <= state.front) {
      const y = computeIncidentDisplacement(
        state.A,
        state.k,
        x,
        state.omega,
        state.t
      );
      p.vertex(x, p.height / 2 + y);
    }
  }
  p.endShape();
  (p.drawingContext as CanvasRenderingContext2D).setLineDash([]);

  // 反射波（赤）
  if (state.front > state.reflectX) {
    const reflectedFront = p.max(0, 2 * state.reflectX - state.front);
    const mirrorOrigin = 2 * state.reflectX;
    p.stroke(...REFLECTED_COLOR);
    p.strokeWeight(2);
    p.beginShape();
    for (let x = 0; x < p.width; x++) {
      if (x >= reflectedFront && x <= state.reflectX) {
        const y = computeReflectedDisplacement(
          state.A,
          state.k,
          mirrorOrigin,
          x,
          state.omega,
          state.t,
          state.mode
        );
        p.vertex(x, p.height / 2 + y);
      }
    }
    p.endShape();

    // 固定端：壁より右の反射波（点線）
    if (state.mode === "fixed") {
      p.stroke(...REFLECTED_COLOR);
      (p.drawingContext as CanvasRenderingContext2D).setLineDash(DASH_PATTERN);
      p.beginShape();
      for (let x = 0; x < p.width; x++) {
        if (x >= state.reflectX && x <= state.front) {
          const y = computeReflectedDisplacement(
            state.A,
            state.k,
            mirrorOrigin,
            x,
            state.omega,
            state.t,
            "fixed"
          );
          p.vertex(x, p.height / 2 + y);
        }
      }
      p.endShape();
      (p.drawingContext as CanvasRenderingContext2D).setLineDash([]);
    }
  }

  // 合成波（緑）
  if (state.front > state.reflectX) {
    const reflectedFront = p.max(0, 2 * state.reflectX - state.front);
    const mirrorOrigin = 2 * state.reflectX;
    p.stroke(...COMBINED_COLOR);
    p.strokeWeight(2.5);
    p.beginShape();
    for (let x = 0; x < p.width; x++) {
      if (x >= reflectedFront && x <= state.reflectX) {
        const y = computeCombinedDisplacement(
          state.A,
          state.k,
          x,
          state.omega,
          state.t,
          mirrorOrigin,
          state.mode
        );
        p.vertex(x, p.height / 2 + y);
      }
    }
    p.endShape();

    // 壁の点（合成波の端点）
    p.strokeWeight(8);
    if (state.mode === "free") {
      p.point(
        state.reflectX,
        p.height / 2 +
          2 *
            computeIncidentDisplacement(
              state.A,
              state.k,
              state.reflectX,
              state.omega,
              state.t
            )
      );
    } else {
      p.point(state.reflectX, p.height / 2);
    }
  }

  if (state.running) {
    state.t += state.v;
    state.front = computeWaveFront(state.v, state.t, 2 * state.reflectX);
  }
}

/**
 * 反射壁の位置とキャンバス中央を起点にグリッド線を描画し、中央に基準線を引く。
 * @param p - p5インスタンス
 */
function drawBackgroundGrid(p: p5) {
  const wavelength = p.TWO_PI / state.k;
  // 壁位置（state.reflectX）とキャンバス中央（p.height/2）を原点に、左右・上下へグリッド線を引く
  const cs = new CoordinateSystem({
    originX: state.reflectX,
    originY: p.height / 2
  });
  drawGrid(p, cs, {
    stepX: wavelength / 8,
    stepY: state.A / 2,
    color: p.color(142, 216, 236)
  });
  p.stroke(0);
  p.strokeWeight(2);
  p.line(0, p.height / 2, p.width, p.height / 2);
}

/**
 * 反射の条件（自由端／固定端）に応じた色で反射壁を描画する。
 * @param p - p5インスタンス
 */
function drawReflectWall(p: p5) {
  if (state.mode === "free") p.stroke(236, 193, 56);
  else p.stroke(0, 171, 158);
  p.strokeWeight(3);
  p.line(state.reflectX, 0, state.reflectX, p.height);
}
