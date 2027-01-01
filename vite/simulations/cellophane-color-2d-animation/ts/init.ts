// init.jsは初期処理専用のファイルです。

import type p5 from "p5";
import { normalizeValue } from "./input.js";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { state } from "./state.js";
import {
  onScreenshotClick,
  cellophaneAddButtonFunction,
  cellophaneRemoveButtonFunction
} from "./element-function.js";
import {
  STAGE_SIZE,
  STAGE_HALF_SIZE,
  TAPE_WIDTH_SLIDER_MIN,
  TAPE_WIDTH_SLIDER_MAX,
  TAPE_WIDTH_SLIDER_DEFAULT,
  BLANK_IMAGE_GRAY_LEVEL,
  OPD_RANGE
} from "./constants.js";

/**
 * DOM要素の生成
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.polarizerSelect = p.select("#polarizerSelect")!;
  state.cellophaneAddButton = p.select("#cellophaneAddButton")!;
  state.cellophaneRemoveButton = p.select("#cellophaneRemoveButton")!;
  state.opdInput = p.select("#opdInput")!;
  state.opdInput.changed(() => normalizeValue(state.opdInput!, OPD_RANGE));
}

/**
 * DOM要素の設定
 * @param p - p5インスタンス
 */
export function elInit(p: p5) {
  state.cellophaneAddButton!.mousePressed(() => cellophaneAddButtonFunction(p));
  state.cellophaneRemoveButton!.mousePressed(() =>
    cellophaneRemoveButtonFunction(p)
  );
  initModal({
    openSelectors: ".js-settings-modal-open",
    modalSelector: "#simulationSettingModal",
    closeSelectors: ".js-modal-close"
  });
}

/**
 * スクリーンショットボタンのUIを初期化する。
 */
export function uiInit() {
  document
    .getElementById("screenshotButton")!
    .addEventListener("click", onScreenshotClick);
}

/**
 * 初期値やシミュレーションの設定
 * @param p - p5インスタンス
 */
export function initValue(p: p5) {
  // テーブルからそれぞれのデータを取得
  state.cmfRowNum = state.cmfTable!.getRowCount();
  state.waveLengthArr = state.cmfTable!.getColumn("wave-length");
  state.waveLengthArr = state.waveLengthArr.map((str) =>
    parseInt(String(str), 10)
  );
  state.xLambda = state.cmfTable!.getColumn("x(lambda)");
  state.yLambda = state.cmfTable!.getColumn("y(lambda)");
  state.zLambda = state.cmfTable!.getColumn("z(lambda)");
  state.osRowNum = state.osTable!.getRowCount();
  state.osArr = state.osTable!.getColumn("optical-strength");
  state.osArrOrigin = state.osTable!.getColumn("optical-strength");
  state.dArr = state.dTable!.getColumn("d");
  state.dRowNum = state.dTable!.getRowCount();
  state.R_all = state.rTable!.getColumn("optical-strength");

  // xyzを格納する配列の初期化(windowResized経由での再呼び出し時に配列が
  // 肥大化しないよう、pushする前に空にリセットする)
  state.xArrAfter.length = 0;
  state.yArrAfter.length = 0;
  state.zArrAfter.length = 0;
  state.xArrBefore.length = 0;
  state.yArrBefore.length = 0;
  state.zArrBefore.length = 0;
  state.Intensity_all_box.length = 0;
  state.R_os.length = 0;
  for (let i = 0; i < state.osRowNum; i++) {
    state.xArrAfter.push(0);
    state.yArrAfter.push(0);
    state.zArrAfter.push(0);
    state.xArrBefore.push(0);
    state.yArrBefore.push(0);
    state.zArrBefore.push(0);
    state.Intensity_all_box.push(0);
    state.R_os.push(0);
  }

  state.colabNum = 0;
  state.precolabNum = state.colabNum;
  state.cellophaneNum = 0;

  //分割計算する際に必要な配列
  for (let n = 1; n <= 15; n++) {
    state.last_otherCellophaneNums[n - 1] = 1;
    state.last_targetAngles[n - 1] = 1;
    state.last_opt[n - 1] = 1;
  }
  state.last_polarizer = state.polarizerSelect!.value();
  state.last_opt1 = state.opdInput!.value();
  // クラスター分類の際のsetup
  p.colorMode(p.RGB, 255, 255, 255);
  state.copyimg = state.img2!.get();
  state.clusterCount = 0;
  state.clusterCount1 = 0;
  state.Cluster1isDead = false;
  state.changeisDead = false;
  document.getElementById("mainSpectrumGraphParent")!.style.display = "block"; //On
  document.getElementById("mainSpectrumGraphParent0")!.style.display = "none"; //OFf
}

/**
 * テープの幅のスライダーや、補助線・素材の種類などを選ぶラジオボタンを作成する。
 * @param p - p5インスタンス
 */
export function createSliderandRadio(p: p5) {
  state.slider = p.createSlider(
    TAPE_WIDTH_SLIDER_MIN,
    TAPE_WIDTH_SLIDER_MAX,
    TAPE_WIDTH_SLIDER_DEFAULT
  ); //テープの幅を決定するslider
  state.slider.position(50, 100);
  state.lastSlider = state.slider.value();
  state.lineradio = p.createRadio();
  state.lineradio.option("補助線あり");
  state.lineradio.option("補助線なし");
  state.lineradio.selected("補助線なし");
  state.lineradio.position(400, 130);
  state.optRadio = p.createRadio();
  state.optRadio.option("セロハンテープ");
  state.optRadio.option("OPPフィルム");
  state.optRadio.position(400, 100);
  state.optRadio.selected("セロハンテープ");
  state.preValue = state.optRadio.value();
}

/**
 * 白画像を定位置に配置し、pixelsの色を初期値にする。入力画像のサイズを設定する。
 */
export function createStartimg() {
  state.img!.resize(STAGE_SIZE, STAGE_SIZE);
  state.centerX = STAGE_HALF_SIZE;
  state.centerY = STAGE_HALF_SIZE;
  state.img!.loadPixels();
  for (let i = 0; i < state.img!.pixels.length; i += 4) {
    state.img!.pixels[i] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 1] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 2] = BLANK_IMAGE_GRAY_LEVEL;
    state.img!.pixels[i + 3] = 255; // 7.13までは80
  }
  state.img!.updatePixels();
  //img2.resize(200, 200);
}
