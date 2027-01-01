// class.js はMaterialクラス管理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { computeSlideDisplacement } from "./physics.js";

/**
 * 矢印の先端の三角形を描画する。
 * @param p - p5インスタンス
 * @param a - 矢印先端のx座標
 * @param b - 矢印先端のy座標
 * @param n - 矢印の向き（"gravity" | "vertical" | "horizontal" | "normal"）
 */
function arrow(
  p: p5,
  a: number,
  b: number,
  n: "gravity" | "vertical" | "horizontal" | "normal"
) {
  if (n === "gravity") {
    p.triangle(
      a,
      b,
      a - state.minimumUnit / 2,
      b - state.minimumUnit / 2,
      a + state.minimumUnit / 2,
      b - state.minimumUnit / 2
    );
  } else if (n === "vertical") {
    p.triangle(
      a,
      b,
      a +
        (state.minimumUnit / 2) *
          (p.sin(p.radians(state.slopeAngle)) -
            p.cos(p.radians(state.slopeAngle))),
      b -
        (state.minimumUnit / 2) *
          (p.cos(p.radians(state.slopeAngle)) +
            p.sin(p.radians(state.slopeAngle))),
      a +
        (state.minimumUnit / 2) *
          (p.sin(p.radians(state.slopeAngle)) +
            p.cos(p.radians(state.slopeAngle))),
      b +
        (state.minimumUnit / 2) *
          (-p.cos(p.radians(state.slopeAngle)) +
            p.sin(p.radians(state.slopeAngle)))
    );
  } else if (n === "horizontal") {
    p.triangle(
      a,
      b,
      a -
        (state.minimumUnit / 2) *
          (p.sin(p.radians(state.slopeAngle)) +
            p.cos(p.radians(state.slopeAngle))),
      b +
        (state.minimumUnit / 2) *
          (p.cos(p.radians(state.slopeAngle)) -
            p.sin(p.radians(state.slopeAngle))),
      a -
        (state.minimumUnit / 2) *
          (-p.sin(p.radians(state.slopeAngle)) +
            p.cos(p.radians(state.slopeAngle))),
      b -
        (state.minimumUnit / 2) *
          (p.cos(p.radians(state.slopeAngle)) +
            p.sin(p.radians(state.slopeAngle)))
    );
  } else if (n === "normal") {
    p.triangle(
      a,
      b,
      a -
        (state.minimumUnit / 2) *
          (p.sin(p.radians(state.slopeAngle)) +
            p.cos(p.radians(state.slopeAngle))),
      b +
        (state.minimumUnit / 2) *
          (p.cos(p.radians(state.slopeAngle)) -
            p.sin(p.radians(state.slopeAngle))),
      a +
        (state.minimumUnit / 2) *
          (p.cos(p.radians(state.slopeAngle)) -
            p.sin(p.radians(state.slopeAngle))),
      b +
        (state.minimumUnit / 2) *
          (p.sin(p.radians(state.slopeAngle)) +
            p.cos(p.radians(state.slopeAngle)))
    );
  }
}

/**
 * 破線を描画する。
 * @param p - p5インスタンス
 * @param aX - 始点のx座標
 * @param aY - 始点のy座標
 * @param bX - 終点のx座標
 * @param bY - 終点のy座標
 * @param w - 線の太さ
 */
function dashedLine(
  p: p5,
  aX: number,
  aY: number,
  bX: number,
  bY: number,
  w: number
) {
  p.stroke(0);
  p.strokeWeight(w);
  (p.drawingContext as CanvasRenderingContext2D).setLineDash([10, 5, 2, 5]);
  p.line(aX, aY, bX, bY);
  (p.drawingContext as CanvasRenderingContext2D).setLineDash([]);
  p.strokeWeight(5);
}

/**
 * 坂の上の物体と、力の矢印（表示パターンに応じて）を描画する。
 * @param p - p5インスタンス
 * @param a - 物体左上頂点のx座標
 * @param b - 物体左上頂点のy座標
 * @param sort - 表示パターン（1〜3）
 * @param w - 質量
 */
function rectMaterial(p: p5, a: number, b: number, sort: number, w: number) {
  p.stroke(0);
  p.fill(255);
  p.quad(
    a,
    b,
    a + state.materialHeight * p.sin(p.radians(state.slopeAngle)),
    b - state.materialHeight * p.cos(p.radians(state.slopeAngle)),
    a +
      state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
      state.materialHeight * p.sin(p.radians(state.slopeAngle)),
    b +
      state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
      state.materialHeight * p.cos(p.radians(state.slopeAngle)),
    a + state.materialWidth * p.cos(p.radians(state.slopeAngle)),
    b + state.materialWidth * p.sin(p.radians(state.slopeAngle))
  );
  p.fill(0);
  const ARROW_LENGTH = w * state.gravity;
  if (sort === 1) {
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      1
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      "gravity"
    );
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
      1
    );
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle))),
      1
    );
    p.line(
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle)))
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
      "vertical"
    );
    p.line(
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle)))
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle))),
      "horizontal"
    );
  }
  if (sort === 2) {
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
      1
    );
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle))),
      1
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle))),
      "horizontal"
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
      "vertical"
    );
    p.line(
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      "gravity"
    );
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 -
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
      1
    );
    dashedLine(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH *
          p.sin(p.radians(state.slopeAngle)) *
          p.cos(p.radians(state.slopeAngle)),
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH * p.sq(p.sin(p.radians(state.slopeAngle))),
      1
    );
  }
  if (sort === 3) {
    p.line(
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH
    );
    arrow(
      p,
      a +
        (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
          state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
          2,
      b +
        (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
          state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
          2 +
        ARROW_LENGTH,
      "gravity"
    );
  }
  p.stroke(255, 0, 0);
  p.fill(255, 0, 0);
  p.line(
    a +
      (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
        state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
        2 -
      (state.materialHeight / 2) * p.sin(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.cos(p.radians(state.slopeAngle)),
    b +
      (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
        state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
        2 +
      (state.materialHeight / 2) * p.cos(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.sin(p.radians(state.slopeAngle)),
    a +
      (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
        state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
        2 -
      (state.materialHeight / 2) * p.sin(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.cos(p.radians(state.slopeAngle)) +
      ARROW_LENGTH *
        p.cos(p.radians(state.slopeAngle)) *
        p.sin(p.radians(state.slopeAngle)),
    b +
      (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
        state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
        2 +
      (state.materialHeight / 2) * p.cos(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.sin(p.radians(state.slopeAngle)) -
      ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle)))
  );
  arrow(
    p,
    a +
      (state.materialWidth * p.cos(p.radians(state.slopeAngle)) +
        state.materialHeight * p.sin(p.radians(state.slopeAngle))) /
        2 -
      (state.materialHeight / 2) * p.sin(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.cos(p.radians(state.slopeAngle)) +
      ARROW_LENGTH *
        p.cos(p.radians(state.slopeAngle)) *
        p.sin(p.radians(state.slopeAngle)),
    b +
      (state.materialWidth * p.sin(p.radians(state.slopeAngle)) -
        state.materialHeight * p.cos(p.radians(state.slopeAngle))) /
        2 +
      (state.materialHeight / 2) * p.cos(p.radians(state.slopeAngle)) -
      (state.minimumUnit / 2) * p.sin(p.radians(state.slopeAngle)) -
      ARROW_LENGTH * p.sq(p.cos(p.radians(state.slopeAngle))),
    "normal"
  );
}

/**
 * 坂を滑る物体を表すクラス。
 */
export class Material {
  materialX: number;
  materialY: number;
  materialWeight: number;
  sort: number;

  /**
   * @param p - p5インスタンス
   * @param m_w - 質量[kg]
   * @param s - 表示パターン（1〜3）
   */
  constructor(p: p5, m_w: number, s: number) {
    this.materialX = state.referencePoint;
    this.materialY =
      state.groundHeight -
      state.slopeWidth * p.tan(p.radians(state.slopeAngle));
    this.materialWeight = m_w;
    this.sort = s;
  }

  /**
   * 物体の位置を更新し、描画する。
   * @param p - p5インスタンス
   */
  _draw(p: p5) {
    if (state.clickedCount === true) {
      const { dx, dy } = computeSlideDisplacement(
        state.gravity,
        state.slopeAngle,
        state.count
      );
      this.materialX += dx;
      this.materialY += dy;
    }
    if (
      this.materialX >=
      state.referencePoint +
        state.slopeWidth -
        state.materialWidth * p.cos(p.radians(state.slopeAngle))
    ) {
      this.materialX =
        state.referencePoint +
        state.slopeWidth -
        state.materialWidth * p.cos(p.radians(state.slopeAngle));
      this.materialY =
        state.groundHeight -
        state.materialWidth * p.sin(p.radians(state.slopeAngle));
    }
    rectMaterial(
      p,
      this.materialX,
      this.materialY,
      this.sort,
      this.materialWeight
    );
  }
}
