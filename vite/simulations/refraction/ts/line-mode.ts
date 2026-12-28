// line-mode.jsはlineモードの描画と物理更新専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { computeRefractionAngle, computeSnellRatio } from "./physics.js";
import {
  ANGLE_LIMIT_DEG,
  ROTATE_STEP_DEG,
  ROTATE_FAST_STEP_DEG,
  LONG_PRESS_ACTIVATE_FRAMES,
  LONG_PRESS_FAST_FRAMES,
  HIT_RADIUS_DIVISOR,
  REMOCON_HOTSPOT_X_NUMERATOR,
  REMOCON_HOTSPOT_TOP_Y_NUMERATOR,
  REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR,
  REMOCON_HOTSPOT_RATIO_DENOMINATOR,
  REMOCON_LABEL_OFFSET_NUMERATOR,
  REMOCON_LABEL_OFFSET_DENOMINATOR,
  REMOCON_LABEL_WIDTH_DIVISOR,
  REMOCON_LABEL_HEIGHT_DIVISOR,
  REMOCON_LABEL_Y_OFFSET_DIVISOR,
  LIGHT_SOURCE_LENGTH_DIVISOR,
  INCIDENT_ANGLE_COLOR,
  COMPLEMENT_ANGLE_COLOR,
  REFRACTED_ANGLE_COLOR,
  RAY_COLOR,
  AXIS_LINE_COLOR,
  ANGLE_ARC_DIAMETER_DIVISOR,
  ANGLE_LABEL_X_OFFSET_NUMERATOR,
  ANGLE_LABEL_Y_OFFSET_NUMERATOR,
  ANGLE_LABEL_OFFSET_DENOMINATOR
} from "./constants.js";
import { drawRemoteControl } from "@bicpema/lib/components/remote-control.js";

// ============================================================
// line モード
// ============================================================

/**
 * 入射角と相対屈折率から屈折角を計算する（lineモード）。
 * @param p - p5インスタンス
 */
export function lineCalculate(p: p5) {
  state.theta1 = p.radians(state.lightRotateTheta);
  state.n12 = state.n2 / state.n1;
  state.theta2 = computeRefractionAngle(state.theta1, state.n12);
  state.boundary = computeSnellRatio(state.theta1, state.n12);
}

/**
 * リモコンの長押しで入射角を変更し、入射角・屈折率のリモコンと値を描画する（lineモード）。
 * @param p - p5インスタンス
 */
export function lineOperation(p: p5) {
  const { rotateRemocon, nRemocon } = state;
  if (!rotateRemocon || !nRemocon) return;
  if (p.mouseIsPressed) {
    state.count++;
    if (
      p.dist(
        p.width -
          rotateRemocon.width +
          (REMOCON_HOTSPOT_X_NUMERATOR * rotateRemocon.width) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height -
          rotateRemocon.height +
          (REMOCON_HOTSPOT_TOP_Y_NUMERATOR * rotateRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        rotateRemocon.width / HIT_RADIUS_DIVISOR &&
      state.lightRotateTheta < ANGLE_LIMIT_DEG &&
      state.count > LONG_PRESS_ACTIVATE_FRAMES
    ) {
      if (state.count > LONG_PRESS_FAST_FRAMES) {
        state.lightRotateTheta += ROTATE_FAST_STEP_DEG;
      } else {
        state.lightRotateTheta += ROTATE_STEP_DEG;
      }
      state.theta1 = p.radians(state.lightRotateTheta);
      state.theta2 = computeRefractionAngle(state.theta1, state.n12);
      state.n12 = state.n2 / state.n1;
      if (state.lightRotateTheta > ANGLE_LIMIT_DEG) {
        state.lightRotateTheta = ANGLE_LIMIT_DEG;
      }
    }
    if (
      p.dist(
        p.width -
          rotateRemocon.width +
          (REMOCON_HOTSPOT_X_NUMERATOR * rotateRemocon.width) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height -
          rotateRemocon.height +
          (REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR * rotateRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        rotateRemocon.width / HIT_RADIUS_DIVISOR &&
      state.lightRotateTheta > -ANGLE_LIMIT_DEG &&
      state.count > LONG_PRESS_ACTIVATE_FRAMES
    ) {
      if (state.count > LONG_PRESS_FAST_FRAMES) {
        state.lightRotateTheta -= ROTATE_FAST_STEP_DEG;
      } else {
        state.lightRotateTheta -= ROTATE_STEP_DEG;
      }
      state.theta1 = p.radians(state.lightRotateTheta);
      state.theta2 = computeRefractionAngle(state.theta1, state.n12);
      state.n12 = state.n2 / state.n1;
      if (state.lightRotateTheta < -ANGLE_LIMIT_DEG) {
        state.lightRotateTheta = -ANGLE_LIMIT_DEG;
      }
    }
    state.theta1 = p.radians(state.lightRotateTheta);
    state.theta2 = computeRefractionAngle(state.theta1, state.n12);
    state.n12 = state.n2 / state.n1;
  } else {
    state.count = 0;
  }
  p.fill(255);
  p.noStroke();
  drawRemoteControl(
    p,
    rotateRemocon,
    p.width - rotateRemocon.width,
    p.height - rotateRemocon.height,
    rotateRemocon.width,
    rotateRemocon.height
  );
  p.text(
    p.nf(p.abs(state.lightRotateTheta), 1, 1) + "'",
    p.width -
      rotateRemocon.width +
      (REMOCON_LABEL_OFFSET_NUMERATOR * rotateRemocon.width) /
        REMOCON_LABEL_OFFSET_DENOMINATOR,
    p.height -
      rotateRemocon.height +
      rotateRemocon.height / REMOCON_LABEL_Y_OFFSET_DIVISOR,
    rotateRemocon.width / REMOCON_LABEL_WIDTH_DIVISOR,
    rotateRemocon.height / REMOCON_LABEL_HEIGHT_DIVISOR
  );
  drawRemoteControl(
    p,
    nRemocon,
    0,
    p.height / 2 - nRemocon.height,
    nRemocon.width,
    nRemocon.height
  );
  p.text(
    p.nf(state.n2, 1, 1) + "'",
    (REMOCON_LABEL_OFFSET_NUMERATOR * nRemocon.width) /
      REMOCON_LABEL_OFFSET_DENOMINATOR,
    p.height / 2 -
      nRemocon.height +
      nRemocon.height / REMOCON_LABEL_Y_OFFSET_DIVISOR,
    nRemocon.width / REMOCON_LABEL_WIDTH_DIVISOR,
    nRemocon.height / REMOCON_LABEL_HEIGHT_DIVISOR
  );
  drawRemoteControl(
    p,
    nRemocon,
    0,
    p.height / 2,
    nRemocon.width,
    nRemocon.height
  );
  p.text(
    p.nf(state.n1, 1, 1) + "'",
    (REMOCON_LABEL_OFFSET_NUMERATOR * nRemocon.width) /
      REMOCON_LABEL_OFFSET_DENOMINATOR,
    p.height / 2 + nRemocon.height / REMOCON_LABEL_Y_OFFSET_DIVISOR,
    nRemocon.width / REMOCON_LABEL_WIDTH_DIVISOR,
    nRemocon.height / REMOCON_LABEL_HEIGHT_DIVISOR
  );
}

/**
 * 入射角・屈折角などを表す円弧と角度の値、境界面と法線の軸を描画する（lineモード）。
 * @param p - p5インスタンス
 */
export function lineBackgroundSetting(p: p5) {
  p.noFill();
  p.strokeWeight(5);
  p.stroke(255);
  if (state.boundary > -1 && state.boundary < 1) {
    if (state.theta1 > 0) {
      p.stroke(...INCIDENT_ANGLE_COLOR);
      p.arc(
        p.width / 2,
        p.height / 2,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.PI / 2,
        state.theta1 + p.PI / 2
      );
      p.stroke(...COMPLEMENT_ANGLE_COLOR);
      p.arc(
        p.width / 2,
        p.height / 2,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        -state.theta1 + p.PI / 2,
        p.PI / 2
      );
      if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
        p.stroke(...REFRACTED_ANGLE_COLOR);
        p.arc(
          p.width / 2,
          p.height / 2,
          p.height / ANGLE_ARC_DIAMETER_DIVISOR,
          p.height / ANGLE_ARC_DIAMETER_DIVISOR,
          (3 * p.PI) / 2,
          state.theta2 + (3 * p.PI) / 2
        );
      }
    } else {
      p.stroke(...INCIDENT_ANGLE_COLOR);
      p.arc(
        p.width / 2,
        p.height / 2,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        state.theta1 + p.PI / 2,
        p.PI / 2
      );
      p.stroke(...COMPLEMENT_ANGLE_COLOR);
      p.arc(
        p.width / 2,
        p.height / 2,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.height / ANGLE_ARC_DIAMETER_DIVISOR,
        p.PI / 2,
        -state.theta1 + p.PI / 2
      );
      if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
        p.stroke(...REFRACTED_ANGLE_COLOR);
        p.arc(
          p.width / 2,
          p.height / 2,
          p.height / ANGLE_ARC_DIAMETER_DIVISOR,
          p.height / ANGLE_ARC_DIAMETER_DIVISOR,
          state.theta2 + (3 * p.PI) / 2,
          (3 * p.PI) / 2
        );
      }
    }
    p.fill(255);
    p.noStroke();
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 -
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 +
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
    if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
      p.text(
        p.nf(p.abs(p.degrees(state.theta2)), 1, 1) + "'",
        p.width / 2 +
          (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
            ANGLE_LABEL_OFFSET_DENOMINATOR,
        p.height / 2 -
          (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
            ANGLE_LABEL_OFFSET_DENOMINATOR
      );
    }
  } else if (state.theta1 > 0) {
    p.stroke(...INCIDENT_ANGLE_COLOR);
    p.arc(
      p.width / 2,
      p.height / 2,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.PI / 2,
      state.theta1 + p.PI / 2
    );
    p.stroke(...COMPLEMENT_ANGLE_COLOR);
    p.arc(
      p.width / 2,
      p.height / 2,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      -state.theta1 + p.PI / 2,
      p.PI / 2
    );
    p.fill(255);
    p.noStroke();
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 -
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 +
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
  } else {
    p.stroke(...INCIDENT_ANGLE_COLOR);
    p.arc(
      p.width / 2,
      p.height / 2,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      state.theta1 + p.PI / 2,
      p.PI / 2
    );
    p.stroke(...COMPLEMENT_ANGLE_COLOR);
    p.arc(
      p.width / 2,
      p.height / 2,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.height / ANGLE_ARC_DIAMETER_DIVISOR,
      p.PI / 2,
      -state.theta1 + p.PI / 2
    );
    p.fill(255);
    p.noStroke();
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 -
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
    p.text(
      p.nf(p.abs(p.degrees(state.theta1)), 1, 1) + "'",
      p.width / 2 +
        (ANGLE_LABEL_X_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR,
      p.height / 2 +
        (ANGLE_LABEL_Y_OFFSET_NUMERATOR * p.width) /
          ANGLE_LABEL_OFFSET_DENOMINATOR
    );
  }
  p.stroke(...AXIS_LINE_COLOR);
  p.strokeWeight(5);
  p.line(p.width / 2, 0, p.width / 2, p.height);
  p.line(0, p.height / 2, p.width, p.height / 2);
}

/**
 * 入射光・反射光・屈折光を、反射率に応じた明るさの直線で描画する（lineモード）。
 * @param p - p5インスタンス
 */
export function lineRays(p: p5) {
  const s = p.sq(
    (state.n1 * p.cos(state.theta1) - state.n2 * p.cos(state.theta2)) /
      (state.n1 * p.cos(state.theta1) + state.n2 * p.cos(state.theta2))
  );
  const pr = p.sq(
    (state.n1 * p.cos(state.theta2) - state.n2 * p.cos(state.theta1)) /
      (state.n1 * p.cos(state.theta2) + state.n2 * p.cos(state.theta1))
  );
  const strength = (s + pr) / 2;
  p.strokeWeight(5);
  p.stroke(...RAY_COLOR);
  p.line(
    p.width / 2,
    p.height / 2,
    p.width / 2 -
      (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
        p.sin(state.theta1),
    p.height / 2 +
      (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
        p.cos(state.theta1)
  );
  if (state.boundary > -1 && state.boundary < 1) {
    p.stroke(...RAY_COLOR, 255 * strength);
  } else {
    p.stroke(...RAY_COLOR);
  }
  p.line(
    p.width / 2,
    p.height / 2,
    p.width / 2 + p.width * p.sin(state.theta1),
    p.height / 2 + p.width * p.cos(state.theta1)
  );
  p.stroke(...RAY_COLOR, 255 * (1 - strength));
  p.line(
    p.width / 2,
    p.height / 2,
    p.width / 2 + p.width * p.sin(state.theta2),
    p.height / 2 - p.width * p.cos(state.theta2)
  );
}
