// init.jsは初期処理専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";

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
  state.lensWidth = p.width / 48;
  state.lensHeight = 7 * state.lensWidth;
  state.screenWidth = state.lensWidth / 3;
  state.screenHeight = state.lensHeight;
  headImg.resize(p.width / 10, 0);
  convexLensImg.resize(state.lensWidth, state.lensHeight);
  concaveLensImg.resize(state.lensWidth, state.lensHeight);
  candleImg.resize(0, p.height / 8);
  fImg.resize(0, p.height / 8);
  ledImg.resize(0, p.height / 8);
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
  p.textSize(p.width / 75);
  p.textAlign(p.CENTER, p.CENTER);
}
