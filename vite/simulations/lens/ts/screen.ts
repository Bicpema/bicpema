// screen.jsはスクリーンに映る像の描画専用のファイルです。

import type p5 from "p5";
import {
  WORKBENCH_LENGTH_CM,
  MOUNT_WIDTH,
  MOUNT_HEIGHT,
  OBJECT_COLOR,
  SCREEN_INDICATOR_COLOR,
  SCREEN_TICK_COLOR,
  TINT_ALPHA_NORMAL,
  TINT_ALPHA_DIM
} from "./constants.js";
import { drawLensObject } from "@bicpema/lib/components/lens-object.js";
import { state } from "./state.js";
import { dashedLine } from "./dashed-line.js";

/** スクリーンの像のぼけ量 */
let blurValue: number;

/**
 * スクリーンとスクリーンに映る実像を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
export function screenDisplay(p: p5, img: p5.Image) {
  const a = (4 * p.width) / 10 - state.objectXSlider.value();
  const b =
    (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
    (a - ((4 * p.width) / 10 - state.focusLengthSlider.value()));
  const m = b / a;
  p.fill(255);
  p.noStroke();
  p.text(
    "レンズからの距離:" +
      p.str(
        (
          WORKBENCH_LENGTH_CM *
          (state.screenXSlider.value() / ((4 * p.width) / 10))
        ).toFixed(1)
      ) +
      " cm",
    state.screenXSlider.value() + (5 * p.width) / 10,
    (3 * p.height) / 4 + (1.5 * p.width) / 75
  );
  p.stroke(255);
  if (state.lensSelect.value() !== "凹レンズ") {
    if (a > (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      blurValue = p.map(
        p.abs(b - state.screenXSlider.value()),
        state.screenXSlider.value(),
        0,
        10,
        0
      );
      if (p.abs(blurValue) > 10) {
        blurValue = 10;
      }
      // beginDraw() and endDraw() is not supportet in p5.js, and or often not needed;
      state.pg.background(0);
      state.pg.push();
      state.pg.translate(state.screenHeight / 2 - (img.width * m) / 2, 0);
      state.pg.scale(-1, -1);
      if (state.lensSelect.value() === "半分の凸レンズ") {
        state.pg.tint(255, TINT_ALPHA_NORMAL);
      }
      if (state.lensSelect.value() === "縞々のスリットの凸レンズ") {
        state.pg.tint(255, TINT_ALPHA_DIM);
        if (
          state.candleImg &&
          (p.height / 2 + img.height * m <
            p.height / 2 + state.candleImg.height - state.lensHeight / 12 ||
            p.height / 2 + img.height * m >
              p.height / 2 + state.candleImg.height + state.lensHeight / 12)
        ) {
          state.pg.tint(255, TINT_ALPHA_NORMAL);
        }
      }
      drawLensObject(
        state.pg,
        img,
        -img.width * m,
        -img.height * m,
        img.width * m,
        img.height * m
      );
      state.pg.tint(255, 255);
      state.pg.pop();
      state.pg.filter(p.BLUR, p.abs(blurValue));
      // beginDraw() and endDraw() is not supportet in p5.js, and or often not needed;
      p.image(
        state.pg,
        state.screenXSlider.value() +
          p.width / 2 -
          state.screenHeight / 2 +
          state.screenWidth / 2,
        p.height / 2 - state.screenHeight - 10
      );
      p.noFill();
      p.stroke(...SCREEN_INDICATOR_COLOR);
      p.rect(
        state.screenXSlider.value() +
          p.width / 2 -
          state.screenHeight / 2 +
          state.screenWidth / 2,
        p.height / 2 - (3 * state.screenHeight) / 2 - 10,
        state.screenHeight,
        state.screenHeight
      );
      p.stroke(255);
      dashedLine(
        p,
        state.screenXSlider.value() +
          p.width / 2 -
          state.screenHeight / 2 +
          state.screenWidth / 2,
        p.height / 2 - state.screenHeight - 10,
        state.screenXSlider.value() +
          p.width / 2 +
          state.screenHeight / 2 +
          state.screenWidth / 2,
        p.height / 2 - state.screenHeight - 10
      );
      p.fill(255, 150);
      p.rect(
        state.screenXSlider.value() + p.width / 2,
        p.height / 2 - state.screenHeight / 2,
        state.screenWidth,
        state.screenHeight
      );
      p.stroke(...SCREEN_INDICATOR_COLOR);
      p.line(
        state.screenXSlider.value() + p.width / 2,
        p.height / 2 - state.screenHeight / 2,
        state.screenXSlider.value() + p.width / 2,
        p.height / 2 + state.screenHeight / 2
      );
      p.stroke(255);
      p.line(
        state.screenXSlider.value() + p.width / 2,
        p.height / 2 + state.lensHeight / 2,
        state.screenXSlider.value() + p.width / 2,
        (3 * p.height) / 4
      );
      p.fill(100);
      p.rect(
        state.screenXSlider.value() + p.width / 2 - MOUNT_WIDTH / 2,
        (3 * p.height) / 4 - MOUNT_HEIGHT,
        MOUNT_WIDTH,
        MOUNT_HEIGHT
      );
      p.strokeWeight(1);
      p.fill(255);
      for (
        let i = 0;
        i <= state.screenHeight / 2 / (p.height / (4 * 20));
        i++
      ) {
        if (i % 5 === 0) {
          p.stroke(255, 255);
          p.line(
            state.screenXSlider.value() +
              p.width / 2 -
              state.screenHeight / 2 +
              state.screenWidth / 2,
            p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10,
            state.screenXSlider.value() +
              p.width / 2 +
              state.screenHeight / 2 +
              state.screenWidth / 2 +
              7,
            p.height / 2 - state.screenHeight + +(p.height / (4 * 20)) * i - 10
          );
          p.stroke(...SCREEN_TICK_COLOR);
          p.line(
            state.screenXSlider.value() +
              p.width / 2 -
              state.screenHeight / 2 +
              state.screenWidth / 2,
            p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10,
            state.screenXSlider.value() +
              p.width / 2 +
              state.screenHeight / 2 +
              state.screenWidth / 2,
            p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10
          );
          p.text(
            i / 5,
            // スライダー最大値でも目盛りラベルがcanvas右端をはみ出さないよう、
            // 右端からの余白(p.width/70)を狭くしている
            state.screenXSlider.value() +
              p.width / 2 +
              state.screenHeight / 2 +
              state.screenWidth / 2 +
              p.width / 70,
            p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10
          );
        }
        p.stroke(...SCREEN_TICK_COLOR);
        p.line(
          state.screenXSlider.value() +
            p.width / 2 -
            state.screenHeight / 2 +
            state.screenWidth / 2,
          p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10,
          state.screenXSlider.value() +
            p.width / 2 +
            state.screenHeight / 2 +
            state.screenWidth / 2,
          p.height / 2 - state.screenHeight + (p.height / (4 * 20)) * i - 10
        );
      }
      p.strokeWeight(3);
      p.stroke(...OBJECT_COLOR);
      p.noFill();
      p.rect(
        state.screenXSlider.value() +
          p.width / 2 +
          state.screenWidth / 2 -
          img.width / 2,
        p.height / 2 - state.screenHeight - 10,
        img.width,
        img.height
      );
      p.stroke(255, 255);
    }
  }
}
