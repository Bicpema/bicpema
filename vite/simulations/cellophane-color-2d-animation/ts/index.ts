// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { state } from "./state.js";
import {
  elCreate,
  elInit,
  initValue,
  uiInit,
  createStartimg,
  createSliderandRadio
} from "./init.js";
import { beforeColorCalculate } from "./color-calculation.js";
import { drawSimulation } from "./logic.js";
import {
  cellophaneRemoveButtonFunction,
  onKeyPressed
} from "./element-function.js";
import { FPS, CAMERA_DISTANCE } from "./constants.js";
import { HORSE_IMAGE_URL } from "@bicpema/lib/components/horse.js";
import { loadImageSafely, loadCsvTable } from "../../../utils/load-assets.js";

// FPSはdraw()から毎フレーム呼び出されるprenormal()内からsetup()側へ移設し、
// 一度だけ設定するようにしている。

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController({
    fixedAspectRatio: false,
    is3D: true,
    panelSelector: "#p5Canvas"
  });
  let isFirstDraw = true;

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定・カメラ設定・UIの生成と色計算の初期化を行う。 */
  p.setup = async () => {
    // 等色関数・偏光板の強度分布・光路差の分散特性などのCSVと画像を読み込む
    [
      state.cmfTable,
      state.osTable,
      state.dTableOPP,
      state.dTable,
      state.rTable,
      state.img,
      state.img2
    ] = await Promise.all([
      loadCsvTable(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/data%2Fcmf.csv?alt=media&token=9be657e3-6cdd-4cba-a207-418a46ee66a4",
        "header"
      ), // 等色関数のデータ
      loadCsvTable(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/data%2Fos-pc2-new-6-18.csv?alt=media&token=0ba4f938-5669-456b-81dc-e4c62c66ce46",
        "header"
      ), // 偏光板を一枚通したときの波長毎の強度分布 PC-最新
      loadCsvTable(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/data%2Fdata-d-100-film3.csv?alt=media&token=68edd450-dd93-4b8b-851f-28c1ffe14999",
        "header"
      ), //光路差の分散特性(380nmで100に規格化)
      loadCsvTable(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/data%2Fdata-d-100.csv?alt=media&token=eaf5a4d5-ab04-42fd-8245-eb4896a5eaf5",
        "header"
      ),
      loadCsvTable(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/data%2Fr.csv?alt=media&token=203b2f68-a0c0-42c2-af5e-df5c240ea27d",
        "header"
      ), //偏光板2枚目による強度補正分のdata
      loadImageSafely(
        p,
        "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/img%2Fwhite.png?alt=media&token=038ee120-ec5e-4440-8130-3b764f11d25e"
      ),
      loadImageSafely(p, HORSE_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    elCreate(p);
    elInit(p);
    initValue(p);
    p.frameRate(FPS);
    p.camera(0, 0, CAMERA_DISTANCE, 0, 0, 0, 0, 1, 0);
    createStartimg();
    createSliderandRadio(p);
    uiInit();
    beforeColorCalculate(p).catch((error) => {
      // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
      // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
      console.error("色計算の初期化に失敗しました。", error);
    });
    isSetupDone = true;
  };

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMを再設定し、セロハンを削除して色計算をやり直す。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    elInit(p);
    // cellophaneRemoveButtonFunctionは呼ぶたびにstate.colabNum(組数)を1減らす。
    // state.cellophaneNum(総枚数)は更新されないため、colabNumを基準に
    // 組の数だけ削除する
    while (state.colabNum! > 0) {
      cellophaneRemoveButtonFunction(p);
    }
    initValue(p);
    p.camera(0, 0, CAMERA_DISTANCE, 0, 0, 0, 0, 1, 0);
    beforeColorCalculate(p).catch((error) => {
      // 失敗をユーザーへ通知するUIがないため、原因調査用にログのみ出力する。
      // oxlint-disable-next-line no-console -- 上記コメントの理由により意図的な出力
      console.error("色計算の再初期化に失敗しました。", error);
    });
  };

  /** 上矢印キーが押されたとき、アニメーションの状態を初期化して最初から再生する。 */
  p.keyPressed = () => {
    onKeyPressed(p);
  };
};

new p5(sketch);
