// logic.jsはシミュレーションの描画処理と物理更新専用のファイルです。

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
  MODE_TAB_COUNT,
  MODE_TAB_WIDTH_DIVISOR,
  MODE_TAB_HEIGHT_DIVISOR,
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

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(0);
  if (state.simulationMode === "animation") {
    animationRays(p);
    animationBackgroundSetting(p);
    animationOperation(p);
    animationCalculate(p);
  }
  if (state.simulationMode === "line") {
    lineRays(p);
    lineBackgroundSetting(p);
    lineOperation(p);
    lineCalculate(p);
  }
  if (state.simulationMode === "animationMax") {
    animationMaxRays(p);
    animationMaxBackgroundSetting(p);
    animationMaxOperation(p);
    animationMaxCalculate(p);
  }
  if (state.simulationMode === "lineMax") {
    lineMaxRays(p);
    lineMaxBackgroundSetting(p);
    lineMaxOperation(p);
    lineMaxCalculate(p);
  }
  lightResource(p);
  drawModeTabs(p);
}

/**
 * 右上の表示モード切り替えタブを描画する。
 * @param p - p5インスタンス
 */
function drawModeTabs(p: p5) {
  p.noFill();
  p.stroke(255);
  p.push();
  // "animationMax"がボタン幅(width/8)に収まるよう縮小する
  p.textSize(p.width / 75);
  for (let i = 0; i < MODE_TAB_COUNT; i++) {
    p.fill(100);
    p.stroke(255);
    p.rect(
      p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR,
      0,
      p.width / MODE_TAB_WIDTH_DIVISOR,
      p.height / MODE_TAB_HEIGHT_DIVISOR,
      100
    );
    p.fill(255);
    p.noStroke();
    if (i === 0) {
      p.text(
        "animation",
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR,
        0,
        p.width / MODE_TAB_WIDTH_DIVISOR,
        p.height / MODE_TAB_HEIGHT_DIVISOR
      );
    }
    if (i === 1) {
      p.text(
        "animationMax",
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR,
        0,
        p.width / MODE_TAB_WIDTH_DIVISOR,
        p.height / MODE_TAB_HEIGHT_DIVISOR
      );
    }
    if (i === 2) {
      p.text(
        "line",
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR,
        0,
        p.width / MODE_TAB_WIDTH_DIVISOR,
        p.height / MODE_TAB_HEIGHT_DIVISOR
      );
    }
    if (i === 3) {
      p.text(
        "lineMax",
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR,
        0,
        p.width / MODE_TAB_WIDTH_DIVISOR,
        p.height / MODE_TAB_HEIGHT_DIVISOR
      );
    }
  }
  p.pop();
}

/**
 * 光源（レーザー光源）を描画する。
 * @param p - p5インスタンス
 */
function lightResource(p: p5) {
  p.strokeWeight(1);
  p.push();
  p.translate(p.width / 2, p.height / 2);
  p.fill(0);
  p.stroke(255);
  p.rotate(p.radians(state.lightRotateTheta));
  p.rect(
    -p.width / 48,
    p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR,
    p.width / 24,
    p.height / LIGHT_SOURCE_LENGTH_DIVISOR
  );
  p.pop();
}

// ============================================================
// animation モード
// ============================================================

/**
 * 入射角と相対屈折率から屈折角を計算し、光の粒の進む速度と位置を更新する（animationモード）。
 * @param p - p5インスタンス
 */
function animationCalculate(p: p5) {
  state.theta1 = p.radians(state.lightRotateTheta);
  state.n12 = state.n2 / state.n1;
  state.theta2 = computeRefractionAngle(state.theta1, state.n12);
  state.boundary = computeSnellRatio(state.theta1, state.n12);
  if (state.boundary > -1 && state.boundary < 1) {
    if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
      if (state.raysY > p.height / 2) {
        state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
        state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
      } else {
        state.raysSpeedX = state.raysSpeed * p.cos(state.theta2 + p.PI / 2);
        state.raysSpeedY = state.raysSpeed * p.sin(state.theta2 + p.PI / 2);
        state.raysX2 -= state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
        state.raysY2 += state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
      }
    } else {
      state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
      state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
    }
    state.raysX -= state.raysSpeedX;
    state.raysY -= state.raysSpeedY;
  } else {
    state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
    state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
    if (state.theta1 > 0) {
      if (state.raysX > p.width / 2) {
        state.raysX -= state.raysSpeedX;
        state.raysY += state.raysSpeedY;
      } else {
        state.raysX -= state.raysSpeedX;
        state.raysY -= state.raysSpeedY;
      }
    }
    if (state.theta1 < 0) {
      if (state.raysX > p.width / 2) {
        state.raysX -= state.raysSpeedX;
        state.raysY -= state.raysSpeedY;
      } else {
        state.raysX -= state.raysSpeedX;
        state.raysY += state.raysSpeedY;
      }
    }
  }
}

/**
 * リモコンの長押しで入射角を変更し、入射角・屈折率のリモコンと値を描画する（animationモード）。
 * @param p - p5インスタンス
 */
function animationOperation(p: p5) {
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
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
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
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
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
  p.stroke(255);
}

/**
 * 入射角・屈折角などを表す円弧と角度の値、境界面と法線の軸を描画する（animationモード）。
 * @param p - p5インスタンス
 */
function animationBackgroundSetting(p: p5) {
  p.noFill();
  p.strokeWeight(5);
  p.stroke(255);
  if (state.boundary > -1 && state.boundary < 1) {
    if (state.raysY <= p.height / 2) {
      if (state.theta1 >= 0 && state.raysX >= p.width / 2) {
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
        if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
          p.stroke(...REFRACTED_ANGLE_COLOR);
          p.noFill();
          p.arc(
            p.width / 2,
            p.height / 2,
            p.height / ANGLE_ARC_DIAMETER_DIVISOR,
            p.height / ANGLE_ARC_DIAMETER_DIVISOR,
            (3 * p.PI) / 2,
            state.theta2 + (3 * p.PI) / 2
          );
        }
      }
      if (state.theta1 < 0 && state.raysX <= p.width / 2) {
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
        if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
          p.stroke(...REFRACTED_ANGLE_COLOR);
          p.noFill();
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
    }
  } else if (state.theta1 >= 0) {
    if (state.raysX >= p.width / 2) {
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
    }
  } else if (state.raysX <= p.width / 2) {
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
 * 反射率に応じた明るさで光の粒の軌跡をグラフィックスに描き足して表示し、操作時には軌跡をリセットする（animationモード）。
 * @param p - p5インスタンス
 */
function animationRays(p: p5) {
  const { pg, rotateRemocon, nRemocon } = state;
  if (!pg || !rotateRemocon || !nRemocon) return;
  const s = p.sq(
    (state.n1 * p.cos(state.theta1) - state.n2 * p.cos(state.theta2)) /
      (state.n1 * p.cos(state.theta1) + state.n2 * p.cos(state.theta2))
  );
  const pr = p.sq(
    (state.n1 * p.cos(state.theta2) - state.n2 * p.cos(state.theta1)) /
      (state.n1 * p.cos(state.theta2) + state.n2 * p.cos(state.theta1))
  );
  const strength = (s + pr) / 2;
  // beginDraw() and endDraw() is not supported in p5.js, and or often not needed;
  pg.noStroke();
  pg.fill(...RAY_COLOR);
  if (state.raysY < p.height / 2) {
    pg.fill(...RAY_COLOR, 255 * (1 - strength));
  }
  pg.ellipse(state.raysX, state.raysY, 5, 5);
  if (state.boundary > -1 && state.boundary < 1 && state.raysY < p.height / 2) {
    pg.fill(...RAY_COLOR, 255 * strength);
    pg.ellipse(state.raysX2, state.raysY2, 5, 5);
  }
  if (p.mouseIsPressed) {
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
        rotateRemocon.width / HIT_RADIUS_DIVISOR ||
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
        rotateRemocon.width / HIT_RADIUS_DIVISOR
    ) {
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
      pg.background(0);
    }
    if (
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 +
          (REMOCON_HOTSPOT_TOP_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 +
          (REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 -
          nRemocon.height +
          (REMOCON_HOTSPOT_TOP_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 -
          nRemocon.height +
          (REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR
    ) {
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
      pg.background(0);
    }
    for (let i = 0; i < MODE_TAB_COUNT; i++) {
      if (
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR <
          p.mouseX &&
        p.mouseX <
          p.width -
            ((MODE_TAB_COUNT - i - 1) * p.width) / MODE_TAB_WIDTH_DIVISOR &&
        p.mouseY > 0 &&
        p.mouseY < p.height / MODE_TAB_HEIGHT_DIVISOR
      ) {
        state.raysX =
          p.width / 2 -
          (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
            p.sin(state.theta1);
        state.raysY =
          p.height / 2 +
          (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
            p.cos(state.theta1);
        state.raysX2 = p.width / 2;
        state.raysY2 = p.height / 2;
        pg.background(0);
      }
    }
  }
  // beginDraw() and endDraw() is not supported in p5.js, and or often not needed;
  p.image(pg, 0, 0);
}

// ============================================================
// line モード
// ============================================================

/**
 * 入射角と相対屈折率から屈折角を計算する（lineモード）。
 * @param p - p5インスタンス
 */
function lineCalculate(p: p5) {
  state.theta1 = p.radians(state.lightRotateTheta);
  state.n12 = state.n2 / state.n1;
  state.theta2 = computeRefractionAngle(state.theta1, state.n12);
  state.boundary = computeSnellRatio(state.theta1, state.n12);
}

/**
 * リモコンの長押しで入射角を変更し、入射角・屈折率のリモコンと値を描画する（lineモード）。
 * @param p - p5インスタンス
 */
function lineOperation(p: p5) {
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
function lineBackgroundSetting(p: p5) {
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
function lineRays(p: p5) {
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

// ============================================================
// animationMax モード
// ============================================================

/**
 * 入射角と相対屈折率から屈折角を計算し、光の粒の進む速度と位置を更新する（animationMaxモード）。
 * @param p - p5インスタンス
 */
function animationMaxCalculate(p: p5) {
  state.theta1 = p.radians(state.lightRotateTheta);
  state.n12 = state.n2 / state.n1;
  state.theta2 = computeRefractionAngle(state.theta1, state.n12);
  state.boundary = computeSnellRatio(state.theta1, state.n12);
  if (state.boundary > -1 && state.boundary < 1) {
    if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
      if (state.raysY > p.height / 2) {
        state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
        state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
      } else {
        state.raysSpeedX = state.raysSpeed * p.cos(state.theta2 + p.PI / 2);
        state.raysSpeedY = state.raysSpeed * p.sin(state.theta2 + p.PI / 2);
        state.raysX2 -= state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
        state.raysY2 += state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
      }
    } else {
      state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
      state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
    }
    state.raysX -= state.raysSpeedX;
    state.raysY -= state.raysSpeedY;
  } else {
    state.raysSpeedX = state.raysSpeed * p.cos(state.theta1 + p.PI / 2);
    state.raysSpeedY = state.raysSpeed * p.sin(state.theta1 + p.PI / 2);
    if (state.theta1 > 0) {
      if (state.raysX > p.width / 2) {
        state.raysX -= state.raysSpeedX;
        state.raysY += state.raysSpeedY;
      } else {
        state.raysX -= state.raysSpeedX;
        state.raysY -= state.raysSpeedY;
      }
    }
    if (state.theta1 < 0) {
      if (state.raysX > p.width / 2) {
        state.raysX -= state.raysSpeedX;
        state.raysY -= state.raysSpeedY;
      } else {
        state.raysX -= state.raysSpeedX;
        state.raysY += state.raysSpeedY;
      }
    }
  }
}

/**
 * リモコンの長押しで入射角を変更し、入射角・屈折率のリモコンと値を描画する（animationMaxモード）。
 * @param p - p5インスタンス
 */
function animationMaxOperation(p: p5) {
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
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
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
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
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
  drawRemoteControl(
    p,
    rotateRemocon,
    p.width - rotateRemocon.width,
    p.height - rotateRemocon.height,
    rotateRemocon.width,
    rotateRemocon.height
  );
  p.noStroke();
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
  p.stroke(255);
}

/**
 * 入射角・屈折角などを表す円弧と角度の値、境界面と法線の軸を描画する（animationMaxモード）。
 * @param p - p5インスタンス
 */
function animationMaxBackgroundSetting(p: p5) {
  p.noFill();
  p.strokeWeight(5);
  p.stroke(255);
  if (state.boundary > -1 && state.boundary < 1) {
    if (state.raysY <= p.height / 2) {
      if (state.theta1 >= 0 && state.raysX >= p.width / 2) {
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
        if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
          p.stroke(...REFRACTED_ANGLE_COLOR);
          p.noFill();
          p.arc(
            p.width / 2,
            p.height / 2,
            p.height / ANGLE_ARC_DIAMETER_DIVISOR,
            p.height / ANGLE_ARC_DIAMETER_DIVISOR,
            (3 * p.PI) / 2,
            state.theta2 + (3 * p.PI) / 2
          );
        }
      }
      if (state.theta1 < 0 && state.raysX <= p.width / 2) {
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
        if (state.theta1 !== p.PI / 2 && state.theta1 !== -p.PI / 2) {
          p.stroke(...REFRACTED_ANGLE_COLOR);
          p.noFill();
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
    }
  } else if (state.theta1 >= 0) {
    if (state.raysX >= p.width / 2) {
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
    }
  } else if (state.raysX <= p.width / 2) {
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
 * 反射率によらず最大の明るさで光の粒の軌跡をグラフィックスに描き足して表示し、操作時には軌跡をリセットする（animationMaxモード）。
 * @param p - p5インスタンス
 */
function animationMaxRays(p: p5) {
  const { pg, rotateRemocon, nRemocon } = state;
  if (!pg || !rotateRemocon || !nRemocon) return;
  // beginDraw() and endDraw() is not supported in p5.js, and or often not needed;
  pg.noStroke();
  pg.fill(...RAY_COLOR);
  pg.ellipse(state.raysX, state.raysY, 5, 5);
  if (state.boundary > -1 && state.boundary < 1 && state.raysY < p.height / 2) {
    pg.ellipse(state.raysX2, state.raysY2, 5, 5);
  }
  if (p.mouseIsPressed) {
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
        rotateRemocon.width / HIT_RADIUS_DIVISOR ||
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
        rotateRemocon.width / HIT_RADIUS_DIVISOR
    ) {
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
      pg.background(0);
    }
    if (
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 +
          (REMOCON_HOTSPOT_TOP_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 +
          (REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 -
          nRemocon.height +
          (REMOCON_HOTSPOT_TOP_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR ||
      p.dist(
        (REMOCON_HOTSPOT_X_NUMERATOR * nRemocon.width) /
          REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.height / 2 -
          nRemocon.height +
          (REMOCON_HOTSPOT_BOTTOM_Y_NUMERATOR * nRemocon.height) /
            REMOCON_HOTSPOT_RATIO_DENOMINATOR,
        p.mouseX,
        p.mouseY
      ) <
        nRemocon.width / HIT_RADIUS_DIVISOR
    ) {
      state.raysX =
        p.width / 2 -
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.sin(state.theta1);
      state.raysY =
        p.height / 2 +
        (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
          p.cos(state.theta1);
      state.raysX2 = p.width / 2;
      state.raysY2 = p.height / 2;
      pg.background(0);
    }
    for (let i = 0; i < MODE_TAB_COUNT; i++) {
      if (
        p.width - ((MODE_TAB_COUNT - i) * p.width) / MODE_TAB_WIDTH_DIVISOR <
          p.mouseX &&
        p.mouseX <
          p.width -
            ((MODE_TAB_COUNT - i - 1) * p.width) / MODE_TAB_WIDTH_DIVISOR &&
        p.mouseY > 0 &&
        p.mouseY < p.height / MODE_TAB_HEIGHT_DIVISOR
      ) {
        state.raysX =
          p.width / 2 -
          (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
            p.sin(state.theta1);
        state.raysY =
          p.height / 2 +
          (p.height / 2 - p.height / LIGHT_SOURCE_LENGTH_DIVISOR) *
            p.cos(state.theta1);
        state.raysX2 = p.width / 2;
        state.raysY2 = p.height / 2;
        pg.background(0);
      }
    }
  }
  // beginDraw() and endDraw() is not supported in p5.js, and or often not needed;
  p.image(pg, 0, 0);
}

// ============================================================
// lineMax モード
// ============================================================

/**
 * 入射角と相対屈折率から屈折角を計算する（lineMaxモード）。
 * @param p - p5インスタンス
 */
function lineMaxCalculate(p: p5) {
  state.theta1 = p.radians(state.lightRotateTheta);
  state.n12 = state.n2 / state.n1;
  state.theta2 = computeRefractionAngle(state.theta1, state.n12);
  state.boundary = computeSnellRatio(state.theta1, state.n12);
}

/**
 * リモコンの長押しで入射角を変更し、入射角・屈折率のリモコンと値を描画する（lineMaxモード）。
 * @param p - p5インスタンス
 */
function lineMaxOperation(p: p5) {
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
 * 入射角・屈折角などを表す円弧と角度の値、境界面と法線の軸を描画する（lineMaxモード）。
 * @param p - p5インスタンス
 */
function lineMaxBackgroundSetting(p: p5) {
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
 * 入射光・反射光・屈折光を、反射率によらず最大の明るさの直線で描画する（lineMaxモード）。
 * @param p - p5インスタンス
 */
function lineMaxRays(p: p5) {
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
  p.stroke(...RAY_COLOR);
  p.line(
    p.width / 2,
    p.height / 2,
    p.width / 2 + p.width * p.sin(state.theta1),
    p.height / 2 + p.width * p.cos(state.theta1)
  );
  p.line(
    p.width / 2,
    p.height / 2,
    p.width / 2 + p.width * p.sin(state.theta2),
    p.height / 2 - p.width * p.cos(state.theta2)
  );
}
