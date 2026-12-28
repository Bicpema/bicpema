// logic.jsはシミュレーションの描画処理の入口と、全表示モード共通の描画専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import {
  LIGHT_SOURCE_LENGTH_DIVISOR,
  MODE_TAB_COUNT,
  MODE_TAB_WIDTH_DIVISOR,
  MODE_TAB_HEIGHT_DIVISOR
} from "./constants.js";
import {
  animationCalculate,
  animationOperation,
  animationBackgroundSetting,
  animationRays
} from "./animation-mode.js";
import {
  lineCalculate,
  lineOperation,
  lineBackgroundSetting,
  lineRays
} from "./line-mode.js";
import {
  animationMaxCalculate,
  animationMaxOperation,
  animationMaxBackgroundSetting,
  animationMaxRays
} from "./animation-max-mode.js";
import {
  lineMaxCalculate,
  lineMaxOperation,
  lineMaxBackgroundSetting,
  lineMaxRays
} from "./line-max-mode.js";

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
