// optical-path.jsは光路の描画専用のファイルです。

import type p5 from "p5";
import { LENS_MOUNT_COLOR } from "./constants.js";
import { state } from "./state.js";
import { dashedLine } from "./dashed-line.js";
import { computeObjectDistance } from "./physics.js";

/**
 * レンズの種類と物体の位置に応じた光線を描画する。
 * @param p - p5インスタンス
 * @param img - 物体の画像
 */
export function opticalPathDisplay(p: p5, img: p5.Image) {
  const { headImg } = state;
  if (!headImg) return;
  //変数の設定
  const a = computeObjectDistance(
    (4 * p.width) / 10,
    state.objectXSlider.value()
  );
  let b;
  let m;
  let theta_1;
  let theta_2;

  //凸レンズの場合
  if (state.lensSelect.value() === "凸レンズ") {
    if (a > (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - state.focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      p.line(
        p.width / 2,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        state.objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          state.objectY +
          img.height / 2
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
      const theta_4 = p.atan((img.height * m - img.height / 2) / b);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      p.line(
        p.width / 2,
        p.height / 2 + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_4) +
          p.height / 2 +
          img.height / 2
      );
      if (img.height * m < state.lensHeight / 2) {
        p.line(
          state.objectXSlider.value() + p.width / 10,
          state.objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
        p.line(
          p.width / 2,
          p.height / 2 + img.height * m,
          p.width - headImg.width,
          p.height / 2 + img.height * m
        );
      }
    }
    if (a <= (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
        ((4 * p.width) / 10 - state.focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(
        img.height / ((4 * p.width) / 10 - state.focusLengthSlider.value())
      );
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        state.objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        state.objectXSlider.value() + p.width / 10,
        state.objectY
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      p.line(
        p.width / 2,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
  }

  //凹レンズの場合
  if (state.lensSelect.value() === "凹レンズ") {
    b =
      (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
      (a + ((4 * p.width) / 10 - state.focusLengthSlider.value()));
    m = b / a;
    theta_1 = p.atan(
      img.height / ((4 * p.width) / 10 - state.focusLengthSlider.value())
    );
    theta_2 = p.atan(
      (img.height * m) / ((4 * p.width) / 10 - state.focusLengthSlider.value())
    );
    p.line(
      state.objectXSlider.value() + p.width / 10,
      state.objectY,
      p.width / 2,
      state.objectY
    );
    dashedLine(
      p,
      p.width / 2 - ((4 * p.width) / 10 - state.focusLengthSlider.value()),
      p.height / 2,
      p.width / 2,
      p.height / 2 -
        ((4 * p.width) / 10 - state.focusLengthSlider.value()) * p.tan(theta_1)
    );
    p.line(
      p.width / 2,
      state.objectY,
      p.width - headImg.width,
      p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_1) - img.height
    );
    p.line(
      state.objectXSlider.value() + p.width / 10,
      state.objectY,
      p.width / 2,
      p.height / 2 - img.height * m
    );
    p.line(
      p.width / 2,
      p.height / 2 - img.height * m,
      p.width - headImg.width,
      p.height / 2 - img.height * m
    );
    dashedLine(
      p,
      p.width / 2 - b,
      p.height / 2 - img.height * m,
      p.width / 2,
      p.height / 2 - img.height * m
    );
    dashedLine(
      p,
      p.width / 2,
      p.height / 2 - img.height * m,
      p.width - headImg.width,
      p.height / 2 +
        (p.width / 2 - headImg.width) * p.tan(theta_2) -
        img.height * m
    );
    const theta_3 = p.atan(img.height / a);
    p.line(
      state.objectXSlider.value() + p.width / 10,
      state.objectY,
      p.width - headImg.width,
      p.height / 2 + (p.width / 2 - headImg.width) * p.tan(theta_3)
    );
  }

  //半分の凸レンズの場合
  if (state.lensSelect.value() === "半分の凸レンズ") {
    if (a > state.focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - state.focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      p.line(
        p.width / 2,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        state.objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          state.objectY +
          img.height / 2
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      if (img.height * m < state.lensHeight / 2) {
        p.line(
          state.objectXSlider.value() + p.width / 10,
          state.objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
      }
    }
    if (a <= state.focusLengthSlider.value()) {
      b =
        (a * state.focusLengthSlider.value()) /
        (state.focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(img.height / state.focusLengthSlider.value());
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        state.objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        state.objectXSlider.value() + p.width / 10,
        state.objectY
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      p.line(
        p.width / 2,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
    p.fill(LENS_MOUNT_COLOR);
    p.stroke(LENS_MOUNT_COLOR);
    p.rect(
      p.width / 2 - state.lensWidth / 2,
      p.height / 2,
      state.lensWidth / 2,
      state.lensHeight / 2
    );
    p.stroke(255);
  }

  //縞々のスリットを入れた凸レンズの場合
  if (state.lensSelect.value() === "縞々のスリットの凸レンズ") {
    if (a > (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
        (a - ((4 * p.width) / 10 - state.focusLengthSlider.value()));
      m = b / a;
      theta_1 = p.atan((img.height * m + img.height) / b);
      theta_2 = p.atan(img.height / a);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      const theta_3 = p.atan((img.height / 2 + img.height * m) / b);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY + img.height / 2
      );
      p.line(
        p.width / 2,
        state.objectY + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_3) +
          state.objectY +
          img.height / 2
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        p.height / 2
      );
      const theta_4 = p.atan((img.height * m - img.height / 2) / b);
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        p.height / 2 + img.height / 2
      );
      p.line(
        p.width / 2,
        p.height / 2 + img.height / 2,
        p.width - headImg.width,
        (p.width / 2 - headImg.width) * p.tan(theta_4) +
          p.height / 2 +
          img.height / 2
      );
      if (img.height * m < state.lensHeight / 2) {
        p.line(
          state.objectXSlider.value() + p.width / 10,
          state.objectY,
          p.width / 2,
          p.height / 2 + img.height * m
        );
        if (
          state.candleImg &&
          (p.height / 2 + img.height * m <
            p.height / 2 + state.candleImg.height - state.lensHeight / 12 ||
            p.height / 2 + img.height * m >
              p.height / 2 + state.candleImg.height + state.lensHeight / 12)
        ) {
          p.line(
            p.width / 2,
            p.height / 2 + img.height * m,
            p.width - headImg.width,
            p.height / 2 + img.height * m
          );
        }
      }
    }
    if (a <= (4 * p.width) / 10 - state.focusLengthSlider.value()) {
      b =
        (a * ((4 * p.width) / 10 - state.focusLengthSlider.value())) /
        ((4 * p.width) / 10 - state.focusLengthSlider.value() - a);
      m = b / a;
      theta_1 = p.atan(
        img.height / ((4 * p.width) / 10 - state.focusLengthSlider.value())
      );
      theta_2 = p.atan(img.height / a);
      dashedLine(
        p,
        headImg.width,
        p.height / 2 -
          (p.width / 2 - headImg.width) * p.tan(theta_1) -
          img.height,
        p.width / 2,
        state.objectY
      );
      dashedLine(
        p,
        headImg.width,
        p.height / 2 - (p.width / 2 - headImg.width) * p.tan(theta_2),
        state.objectXSlider.value() + p.width / 10,
        state.objectY
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width / 2,
        state.objectY
      );
      p.line(
        p.width / 2,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (p.width / 2 - headImg.width) * p.tan(theta_1)
      );
      p.line(
        state.objectXSlider.value() + p.width / 10,
        state.objectY,
        p.width - headImg.width,
        state.objectY + (a + p.width / 2 - headImg.width) * p.tan(theta_2)
      );
    }
    p.fill(LENS_MOUNT_COLOR);
    p.stroke(LENS_MOUNT_COLOR);
    p.rect(
      p.width / 2 - state.lensWidth / 2,
      p.height / 2 - state.lensHeight / 12,
      state.lensWidth / 2,
      state.lensHeight / 6
    );
    if (state.candleImg) {
      p.rect(
        p.width / 2 - state.lensWidth / 2,
        p.height / 2 - state.candleImg.height - state.lensHeight / 12,
        state.lensWidth / 2,
        state.lensHeight / 6
      );
      p.rect(
        p.width / 2 - state.lensWidth / 2,
        p.height / 2 + state.candleImg.height - state.lensHeight / 12,
        state.lensWidth / 2,
        state.lensHeight / 6
      );
    }
    p.stroke(255);
  }
}
