// init.jsは初期処理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { computeLayout } from "./layout.js";

/**
 * レンズ・スクリーンの大きさを決め、画像を画面サイズに合わせてリサイズするなどの初期設定を行う。
 * @param p - p5インスタンス
 */
export function initSettings(p: p5) {
  const { headImg, convexLensImg, concaveLensImg, candleImg, fImg, ledImg } =
    state;
  if (
    !headImg ||
    !convexLensImg ||
    !concaveLensImg ||
    !candleImg ||
    !fImg ||
    !ledImg
  ) {
    return;
  }
  state.layout = computeLayout(p.width, p.height);
  const { lensWidth, lensHeight, objectHeight, textSize } = state.layout;
  state.lensWidth = lensWidth;
  state.lensHeight = lensHeight;
  state.screenWidth = state.lensWidth / 3;
  state.screenHeight = state.lensHeight;
  headImg.resize(p.width / 10, 0);
  convexLensImg.resize(state.lensWidth, state.lensHeight);
  concaveLensImg.resize(state.lensWidth, state.lensHeight);
  candleImg.resize(0, objectHeight);
  fImg.resize(0, objectHeight);
  ledImg.resize(0, objectHeight);
  state.objectY = p.height / 2 - candleImg.height;
  if (state.pg) {
    // 作り直すとフィルター用に内部で保持されるWebGLレイヤーがDOMに残り続けるため、リサイズのみ行う
    state.pg.resizeCanvas(state.screenHeight, state.screenHeight / 2);
  } else {
    state.pg = p.createGraphics(state.screenHeight, state.screenHeight / 2);
  }
  p.noFill();
  p.stroke(255);
  p.strokeWeight(3);
  p.textSize(textSize);
  p.textAlign(p.CENTER, p.CENTER);
}
