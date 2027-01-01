// virtual-image.jsは実像・虚像の描画専用のファイルです。

import type p5 from "p5";
import {
  computeConvexLensImageDistance,
  computeConcaveLensImageDistance,
  computeMagnification,
  computeObjectDistance
} from "./physics.js";
import {
  WORKBENCH_LENGTH_CM,
  IMAGE_COLOR,
  OBJECT_COLOR,
  HEAD_TILT_ANGLE_RAD
} from "./constants.js";
import { drawLensObject } from "@bicpema/lib/components/lens-object.js";
import { drawObserverHead } from "@bicpema/lib/components/observer-head.js";
import { state } from "./state.js";
import { clampTextX } from "./layout.js";

/**
 * 物体と、レンズによってできる虚像を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
export function objectAndVirtualImageDisplay(p: p5, img: p5.Image) {
  const { headImg } = state;
  if (!headImg) return;
  //変数の設定
  const a = computeObjectDistance(
    (4 * p.width) / 10,
    state.objectXSlider.value()
  );
  let b;
  let m;

  //物体の描画
  p.noFill();
  drawLensObject(
    p,
    img,
    state.objectXSlider.value() - img.width / 2 + p.width / 10,
    state.objectY,
    img.width,
    img.height
  );
  p.stroke(...OBJECT_COLOR);
  p.rect(
    state.objectXSlider.value() - img.width / 2 + p.width / 10,
    state.objectY,
    img.width,
    img.height
  );
  p.noStroke();
  p.fill(255);
  const distanceLabel =
    "レンズからの距離:" +
    p.str(
      (
        WORKBENCH_LENGTH_CM *
        (1 - state.objectXSlider.value() / ((4 * p.width) / 10))
      ).toFixed(1)
    ) +
    " cm";
  p.text(
    distanceLabel,
    clampTextX(
      state.objectXSlider.value() + p.width / 10,
      p.textWidth(distanceLabel),
      p.width
    ),
    (3 * p.height) / 4 + 1.5 * state.layout.textSize
  );
  p.stroke(255);
  p.noFill();

  //虚像の描画

  //凸レンズの場合
  if (state.lensSelect.value() === "凸レンズ") {
    if (a <= (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b = computeConvexLensImageDistance(
        a,
        (4 * p.width) / 10 - state.focusLengthSlider.value()
      );
      m = computeMagnification(b, a);
      drawLensObject(
        p,
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height /
                  ((4 * p.width) / 10 - state.focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      drawObserverHead(p, headImg, 0, 0, headImg.width, headImg.height);
      p.pop();
    }
  }

  //凹レンズの場合
  if (state.lensSelect.value() === "凹レンズ") {
    b = computeConcaveLensImageDistance(
      a,
      (4 * p.width) / 10 - state.focusLengthSlider.value()
    );
    m = computeMagnification(b, a);
    drawLensObject(
      p,
      img,
      p.width / 2 - b - (img.width * m) / 2,
      p.height / 2 - img.height * m,
      img.width * m,
      img.height * m
    );
    p.stroke(...IMAGE_COLOR);
    p.rect(
      p.width / 2 - b - (img.width * m) / 2,
      p.height / 2 - img.height * m,
      img.width * m,
      img.height * m
    );
    p.stroke(255);
    p.push();
    p.translate(
      p.width - headImg.width,
      p.height / 2 -
        (p.width / 2 - headImg.width) *
          p.tan(
            p.atan(
              img.height /
                ((4 * p.width) / 10 - state.focusLengthSlider.value())
            )
          ) -
        img.height
    );
    p.rotate(-HEAD_TILT_ANGLE_RAD);
    drawObserverHead(p, headImg, 0, 0, headImg.width, headImg.height);
    p.pop();
  }

  //半分の凸レンズの場合
  if (state.lensSelect.value() === "半分の凸レンズ") {
    if (a <= (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b = computeConvexLensImageDistance(
        a,
        (4 * p.width) / 10 - state.focusLengthSlider.value()
      );
      m = computeMagnification(b, a);
      drawLensObject(
        p,
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height /
                  ((4 * p.width) / 10 - state.focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      drawObserverHead(p, headImg, 0, 0, headImg.width, headImg.height);
      p.pop();
    }
  }

  //縞々の凸レンズの場合
  if (state.lensSelect.value() === "縞々のスリットの凸レンズ") {
    if (a <= (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b = computeConvexLensImageDistance(
        a,
        (4 * p.width) / 10 - state.focusLengthSlider.value()
      );
      m = computeMagnification(b, a);
      drawLensObject(
        p,
        img,
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(...IMAGE_COLOR);
      p.rect(
        p.width / 2 - b - (img.width * m) / 2,
        p.height / 2 - img.height * m,
        img.width * m,
        img.height * m
      );
      p.stroke(255);
      p.push();
      p.translate(
        p.width - headImg.width,
        p.height / 2 -
          img.height +
          (p.width / 2 - headImg.width) *
            p.tan(
              p.atan(
                img.height /
                  ((4 * p.width) / 10 - state.focusLengthSlider.value())
              )
            )
      );
      p.rotate(HEAD_TILT_ANGLE_RAD);
      drawObserverHead(p, headImg, 0, 0, headImg.width, headImg.height);
      p.pop();
    }
  }
}
