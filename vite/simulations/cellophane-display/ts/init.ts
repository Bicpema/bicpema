// init.jsは初期処理専用のファイルです。

import { normalizeValue } from "./input.js";
import type p5 from "p5";
import { initModal } from "@bicpema/lib/ui/modal.js";
import { state } from "./state.js";
import {
  cellophaneAddButtonFunction,
  cellophaneRemoveButtonFunction,
  onScreenshotClick
} from "./element-function.js";
import { beforeColorCalculate } from "./color-calculation.js";
import {
  FPS,
  MAX_CELLOPHANE_GROUPS,
  CAMERA_DISTANCE,
  IMAGE_SIZE,
  INITIAL_PIXEL_COLOR,
  TAPE_WIDTH_SLIDER_MIN,
  TAPE_WIDTH_SLIDER_MAX,
  TAPE_WIDTH_SLIDER_DEFAULT,
  OPD_RANGE
} from "./constants.js";

// FPSは draw()から毎フレーム呼び出される prenormal() 内から
// setup()側へ移設し、一度だけ設定するようにしている。

/**
 * p.createRadio()が返すp5.Elementは、実際にはoption()/selected()メソッドを
 * 持つが、`@types/p5`の型定義には含まれていないため、ここで補って扱う。
 */
type RadioElement = p5.Element & {
  /**
   * 選択肢を追加する。
   * @param value - 選択肢の値
   * @param label - 表示ラベル（省略時は値を表示）
   * @returns p5の実装が返す値
   */
  option(value: string, label?: string): unknown;
  /**
   * 選択中の値を設定または取得する。
   * @param value - 選択状態にする値（省略時は取得のみ）
   * @returns 選択中の値など、p5の実装が返す値
   */
  selected(value?: string): unknown;
};

/**
 * DOM要素の参照を取得する。
 * @param p - p5インスタンス
 */
export function elCreate(p: p5) {
  state.polarizerSelect = p.select("#polarizerSelect");
  state.cellophaneAddButton = p.select("#cellophaneAddButton");
  state.cellophaneRemoveButton = p.select("#cellophaneRemoveButton");
  state.opdInput = p.select("#opdInput");
  state.opdInput!.changed(() => normalizeValue(state.opdInput!, OPD_RANGE));
}

/**
 * DOM要素にイベントを設定する。
 * @param p - p5インスタンス
 */
export function elInit(p: p5) {
  state.cellophaneAddButton!.mousePressed(() => cellophaneAddButtonFunction(p));
  state.cellophaneRemoveButton!.mousePressed(() =>
    cellophaneRemoveButtonFunction(p)
  );
  // resizeSimulation()からも呼ばれるため、addEventListenerでの多重登録を避け
  // 上書き型のonclickでハンドラを設定する
  // oxlint-disable-next-line unicorn/prefer-add-event-listener -- 呼び出しのたびに再実行されるため、代入で単一ハンドラのみを保つ
  document.getElementById("screenshotButton")!.onclick = onScreenshotClick;
  initModal({
    openSelectors: ".js-settings-modal-open",
    modalSelector: "#simulationSettingModal",
    closeSelectors: ".js-modal-close"
  });
}

/**
 * 初期値やシミュレーションの設定を行う。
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
  state.R_os.length = 0;
  for (let i = 0; i < state.osRowNum; i++) {
    state.xArrAfter.push(0);
    state.yArrAfter.push(0);
    state.zArrAfter.push(0);
    state.xArrBefore.push(0);
    state.yArrBefore.push(0);
    state.zArrBefore.push(0);
    state.R_os.push(0);
  }

  state.colabNum = 0;
  state.precolabNum = state.colabNum;
  state.cellophaneNum = 0;

  // 分割計算する際に必要な配列
  for (let n = 1; n <= MAX_CELLOPHANE_GROUPS; n++) {
    state.last_otherCellophaneNums[n - 1] = 1;
    state.last_targetAngles[n - 1] = 1;
  }
  state.last_polarizer = state.polarizerSelect!.value();
  state.last_opt1 = state.opdInput!.value();
  p.colorMode(p.RGB, 255, 255, 255);
}

/**
 * 白画像を定位置に配置し, pixelsの色を初期値にする処理。入力画像のサイズを設定する処理。
 */
export function createStartimg() {
  state.img!.resize(IMAGE_SIZE, IMAGE_SIZE);
  state.centerX = IMAGE_SIZE / 2;
  state.centerY = IMAGE_SIZE / 2;
  state.img!.loadPixels();
  for (let i = 0; i < state.img!.pixels.length; i += 4) {
    state.img!.pixels[i] = INITIAL_PIXEL_COLOR[0];
    state.img!.pixels[i + 1] = INITIAL_PIXEL_COLOR[1];
    state.img!.pixels[i + 2] = INITIAL_PIXEL_COLOR[2];
    state.img!.pixels[i + 3] = INITIAL_PIXEL_COLOR[3];
  }
  state.img!.updatePixels();
}

/**
 * スライダーやラジオボタンを作成する処理。
 * @param p - p5インスタンス
 */
export function createSliderandRadio(p: p5) {
  state.slider = p.createSlider(
    TAPE_WIDTH_SLIDER_MIN,
    TAPE_WIDTH_SLIDER_MAX,
    TAPE_WIDTH_SLIDER_DEFAULT
  ); // テープの幅を決定するslider
  state.slider!.position(50, 100);
  state.lastSlider = Number(state.slider!.value());
  const lineradio = p.createRadio() as RadioElement;
  lineradio.option("補助線あり");
  lineradio.option("補助線なし");
  lineradio.selected("補助線なし");
  lineradio.position(400, 130);
  state.lineradio = lineradio;
  const optRadio = p.createRadio() as RadioElement;
  optRadio.option("セロハンテープ");
  optRadio.option("OPPフィルム");
  optRadio.position(400, 100);
  optRadio.selected("セロハンテープ");
  state.optRadio = optRadio;
  state.preValue = state.optRadio!.value();
}

/**
 * シミュレーションの初回セットアップを行う。
 * @param p - p5インスタンス
 */
export function setupSimulation(p: p5) {
  elCreate(p);
  elInit(p);
  initValue(p);
  p.frameRate(FPS);
  p.camera(0, 0, CAMERA_DISTANCE, 0, 0, 0, 0, 1, 0);
  createStartimg();
  createSliderandRadio(p);
  beforeColorCalculate(p).catch((error) => {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error("色計算の初期化に失敗しました。", error);
  });
}

/**
 * windowResized時の再初期化を行う。
 * セロハンの組を全て削除した上で初期値を設定し直す。
 * @param p - p5インスタンス
 */
export function resizeSimulation(p: p5) {
  elInit(p);
  // cellophaneRemoveButtonFunctionは呼ぶたびにstate.colabNum(組数)を1減らす。
  // state.cellophaneNum(総枚数)は更新されないため、colabNumを基準に
  // 組の数だけ削除する
  while (state.colabNum > 0) {
    cellophaneRemoveButtonFunction(p);
  }
  initValue(p);
  p.camera(0, 0, CAMERA_DISTANCE, 0, 0, 0, 0, 1, 0);
  beforeColorCalculate(p).catch((error) => {
    // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
    // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
    console.error("色計算の再初期化に失敗しました。", error);
  });
}
