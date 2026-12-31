// bench.jsは光学台(方眼・レンズ・土台・焦点)の描画専用のファイルです。

import type p5 from "p5";
import {
  WORKBENCH_LENGTH_CM,
  MOUNT_WIDTH,
  MOUNT_HEIGHT,
  GRID_LINE_COLOR,
  FOCUS_MARK_HALF_LENGTH
} from "./constants.js";
import { drawLens } from "@bicpema/lib/components/lens.js";
import { state } from "./state.js";
import { clampTextX } from "./layout.js";

/**
 * 背景、焦点の位置を示す線、方眼を描画する。
 * @param p - p5インスタンス
 */
export function gridDraw(p: p5) {
  const { isCompact, textSize, gridHeight } = state.layout;
  // モバイル幅では横軸の目盛りの数字が重ならないように、5cmごとに表示する
  const labelStep = isCompact ? 25 : 5;
  //背景色
  p.background(0);

  //焦点の線の描画
  p.stroke(255, 255);
  p.line(
    p.width / 2 - ((4 * p.width) / 10 - state.focusLengthSlider.value()),
    p.height / 2 - FOCUS_MARK_HALF_LENGTH,
    p.width / 2 - ((4 * p.width) / 10 - state.focusLengthSlider.value()),
    p.height / 2 + FOCUS_MARK_HALF_LENGTH
  );
  p.line(
    p.width / 2 + ((4 * p.width) / 10 - state.focusLengthSlider.value()),
    p.height / 2 - FOCUS_MARK_HALF_LENGTH,
    p.width / 2 + ((4 * p.width) / 10 - state.focusLengthSlider.value()),
    p.height / 2 + FOCUS_MARK_HALF_LENGTH
  );

  //背景方眼の描画
  p.strokeWeight(3);
  //水平方向の軸
  p.line(p.width / 10, p.height / 2, (9 * p.width) / 10, p.height / 2);
  //垂直方向の軸
  p.line(p.width / 10, p.height / 2 - gridHeight, p.width / 10, p.height / 2);

  //水平方向の方眼
  for (let i = 0; i <= 75; i++) {
    if (i % 5 === 0) {
      p.noStroke();
      if (i % labelStep === 0) {
        p.text(
          WORKBENCH_LENGTH_CM - i / 5,
          ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
          p.height / 2 + textSize
        );
        p.text(
          i / 5,
          ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
          p.height / 2 + textSize
        );
      }
      p.stroke(...GRID_LINE_COLOR);
      p.strokeWeight(1);
    } else {
      p.strokeWeight(0.5);
    }
    p.line(
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
      p.height / 2 - gridHeight,
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 10,
      p.height / 2
    );
    p.line(
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
      p.height / 2 - gridHeight,
      ((p.width / 2 - p.width / 10) * i) / 75 + p.width / 2,
      p.height / 2
    );
  }

  //垂直方向の方眼
  for (let i = 0; i <= 20; i++) {
    if (i % 5 === 0) {
      p.noStroke();
      p.text(
        i / 5,
        // モバイル幅では物体の画像に隠れないように、画面の左端に寄せる
        isCompact ? textSize / 2 : p.width / 10 - textSize,
        p.height / 2 - (gridHeight * i) / 20
      );
      p.stroke(...GRID_LINE_COLOR);
      p.strokeWeight(1);
    } else {
      p.strokeWeight(0.5);
    }
    p.line(
      p.width / 10,
      p.height / 2 - (gridHeight * i) / 20,
      (9 * p.width) / 10,
      p.height / 2 - (gridHeight * i) / 20
    );
  }
  p.stroke(255, 255);
}

/**
 * 選択されたレンズの種類に応じたレンズの画像を描画する。
 * @param p - p5インスタンス
 */
export function lensDraw(p: p5) {
  if (state.lensSelect.value() === "凸レンズ") {
    drawLens(
      p,
      state.convexLensImg!,
      p.width / 2 - state.lensWidth / 2,
      p.height / 2 - state.lensHeight / 2,
      state.convexLensImg!.width,
      state.convexLensImg!.height
    );
  } else if (state.lensSelect.value() === "凹レンズ") {
    drawLens(
      p,
      state.concaveLensImg!,
      p.width / 2 - state.lensWidth / 2,
      p.height / 2 - state.lensHeight / 2,
      state.concaveLensImg!.width,
      state.concaveLensImg!.height
    );
  } else if (state.lensSelect.value() === "半分の凸レンズ") {
    drawLens(
      p,
      state.convexLensImg!,
      p.width / 2 - state.lensWidth / 2,
      p.height / 2 - state.lensHeight / 2,
      state.convexLensImg!.width,
      state.convexLensImg!.height
    );
  } else if (state.lensSelect.value() === "縞々のスリットの凸レンズ") {
    drawLens(
      p,
      state.convexLensImg!,
      p.width / 2 - state.lensWidth / 2,
      p.height / 2 - state.lensHeight / 2,
      state.convexLensImg!.width,
      state.convexLensImg!.height
    );
  }
}

/**
 * 光学台の土台と物体を載せる台を描画する。
 * @param p - p5インスタンス
 */
export function baseDraw(p: p5) {
  p.fill(0);
  p.rect(p.width / 10, (3 * p.height) / 4, (4 * p.width) / 5, p.height / 4);
  p.line(
    state.objectXSlider.value() + p.width / 10,
    p.height / 2,
    state.objectXSlider.value() + p.width / 10,
    (3 * p.height) / 4
  );
  p.rect(
    state.objectXSlider.value() - MOUNT_WIDTH / 2 + p.width / 10,
    (3 * p.height) / 4 - MOUNT_HEIGHT,
    MOUNT_WIDTH,
    MOUNT_HEIGHT
  );
}

/**
 * 焦点の位置のラベルと焦点距離を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像（本関数では使用しない）
 */
export function focusDraw(p: p5, img: p5.Image) {
  const { textSize } = state.layout;
  p.tint(255, 255);
  p.fill(255, 255);
  p.noStroke();
  p.text(
    "focus",
    p.width / 2 - ((4 * p.width) / 10 - state.focusLengthSlider.value()),
    p.height / 2 + 3 * textSize
  );
  const focalLengthLabel =
    "焦点距離:" +
    p.str(
      p
        .map(
          (4 * p.width) / 10 - state.focusLengthSlider.value(),
          (4 * p.width) / 10,
          0,
          WORKBENCH_LENGTH_CM,
          0
        )
        .toFixed(1)
    ) +
    " cm";
  p.text(
    focalLengthLabel,
    clampTextX(
      p.width / 2 - ((4 * p.width) / 10 - state.focusLengthSlider.value()),
      p.textWidth(focalLengthLabel),
      p.width
    ),
    (6 * p.height) / 10 + 1.5 * textSize
  );
  p.stroke(255);
}
