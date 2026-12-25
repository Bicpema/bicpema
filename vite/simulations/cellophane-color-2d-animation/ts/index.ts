// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/bicpema-loading-spinner.js";
import "../../../css/tailwind.css";
import { BicpemaCanvasController } from "@bicpema/lib/bicpema-canvas-controller.js";
import { state } from "./state.js";
import { elCreate, elInit, initValue, uiInit } from "./init.js";
import {
  beforeColorCalculate,
  createStartimg,
  createSliderandRadio,
  drawSimulation
} from "./logic.js";
import { cellophaneRemoveButtonFunction } from "./element-function.js";
import { FPS, CAMERA_DISTANCE } from "./constants.js";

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

  /**
   * 等色関数・偏光板の強度分布・光路差の分散特性などのCSVと画像を読み込む。
   * p5.jsの型定義上、`loadTable()` の戻り値は `object` 型となっているため、
   * 実際の戻り値である `p5.Table` へ明示的にキャストする。
   */
  p.preload = () => {
    state.cmfTable = p.loadTable(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fcsv%2Fcommon%2Fcmf.csv?alt=media&token=df4cb716-5da8-4640-822e-5107acbdb916",
      "csv",
      "header"
    ) as p5.Table; // 等色関数のデータ
    state.osTable = p.loadTable(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fcsv%2Fcommon%2Fos_PC2_new_6.18.csv?alt=media&token=0ba4f938-5669-456b-81dc-e4c62c66ce46",
      "csv",
      "header"
    ) as p5.Table; // 偏光板を一枚通したときの波長毎の強度分布 PC-最新
    state.dTableOPP = p.loadTable(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fcsv%2Fcommon%2Fdata_d_100_film3.csv?alt=media&token=68edd450-dd93-4b8b-851f-28c1ffe14999.csv",
      "csv",
      "header"
    ) as p5.Table; //光路差の分散特性(380nmで100に規格化)
    state.dTable = p.loadTable(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fcsv%2Fcommon%2Fdata_d_100.csv?alt=media&token=eaf5a4d5-ab04-42fd-8245-eb4896a5eaf5",
      "csv",
      "header"
    ) as p5.Table;
    state.rTable = p.loadTable(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fcsv%2Fcommon%2FR.csv?alt=media&token=203b2f68-a0c0-42c2-af5e-df5c240ea27d",
      "csv",
      "header"
    ) as p5.Table; //偏光板2枚目による強度補正分のdata
    state.img = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2F2025%3DDGI%3Dcellophane-color2_ELK%2Fwhite.png?alt=media&token=038ee120-ec5e-4440-8130-3b764f11d25e"
    );
    state.img2 = p.loadImage(
      "https://firebasestorage.googleapis.com/v0/b/bicpema.firebasestorage.app/o/public%2Fassets%2Fimg%2F2025%3DDGI%3Dcellophane-color2_ELK%2FR.jpg?alt=media&token=9e82b742-fe5b-4332-af54-5796f92bd9ba"
    );
  };

  /** キャンバスを生成し、初期設定・カメラ設定・UIの生成と色計算の初期化を行う。 */
  p.setup = () => {
    canvasController.fullScreen(p);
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
    canvasController.resizeScreen(p);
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
    if (p.keyCode === p.UP_ARROW) {
      state.Cluster1isDead = false;
      state.BisDead = false;
      state.CisDead = false;
      state.Bcount = 0;
      state.Bdraw = 0;
      state.DrawisDead = false;
      state.drawT = 0;
      state.drawCount = 0;
      state.changeisDead = false;
    }
  };
};

new p5(sketch);
