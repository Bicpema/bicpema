// index.jsはメインのメソッドを呼び出すためのエントリーポイントです。

import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { RAYS_PER_COLOR } from "./constants.js";
import { elCreate, uiInit, initValue, setCamera } from "./init.js";
import { csvDataLoad, updateColorSwatches } from "./element-function.js";
import { initGraph, initCmfGraph } from "./graph.js";
import { drawSimulation } from "./logic.js";
import { loadCsvTable } from "../../../utils/load-assets.js";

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

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定・CSVデータの反映・グラフの初期化を行う。 */
  p.setup = async () => {
    // スペクトル・RGB・等色関数・光源スペクトルのCSVを読み込む
    [
      state.spectrumSheet,
      state.rgbSheet,
      state.cmfSheet,
      state.lightSourceSpectrumSheet
    ] = await Promise.all([
      loadCsvTable(
        p,
        "https://dl.dropboxusercontent.com/s/vqd8bojsw5z5zxz/spectrumSheet.csv"
      ),
      loadCsvTable(
        p,
        "https://dl.dropboxusercontent.com/s/a2o8jwq7b7234ul/rgbSheet.csv"
      ),
      loadCsvTable(
        p,
        "https://dl.dropboxusercontent.com/s/t00y963w7hitfho/cmfSheet.csv"
      ),
      loadCsvTable(
        p,
        "https://dl.dropboxusercontent.com/s/bsoxh313yvv6wuv/lightSourceSpectrumSheet.csv"
      )
    ]);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    csvDataLoad();
    updateColorSwatches();
    initGraph();
    initCmfGraph();
    uiInit();
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、光線とシミュレーションの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.orbitControl(10, 10, 10);
    p.background(100);
    for (let i = 0; i < RAYS_PER_COLOR; i++) {
      state.rRays[i]._draw(p);
      state.gRays[i]._draw(p);
      state.bRays[i]._draw(p);
    }
    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
    setCamera(p);
  };
};

new p5(sketch);
