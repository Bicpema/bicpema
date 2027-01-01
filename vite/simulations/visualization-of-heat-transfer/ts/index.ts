import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { initSimulation, windowResized } from "./init.js";
import { drawSimulation } from "./logic.js";
import { layoutTemperatureGraph } from "./graph.js";

new p5((p) => {
  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = () => {
    initSimulation(p);
    layoutTemperatureGraph(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレームの描画を行う。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.scale(p.width / 1000);
    drawSimulation(p);
  };

  /** ウィンドウサイズの変更に合わせてキャンバスとDOMの位置を再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    windowResized(p);
    layoutTemperatureGraph(p);
  };
});
