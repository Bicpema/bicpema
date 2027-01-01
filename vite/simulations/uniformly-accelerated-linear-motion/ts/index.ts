import p5 from "p5";
import { hideLoadingSpinner } from "@bicpema/lib/ui/loading-spinner.js";
import "../../../css/tailwind.css";
import { state } from "./state.js";
import { BicpemaCanvasController } from "@bicpema/lib/canvas/canvas-controller.js";
import { elCreate, initValue } from "./init.js";
import { V_W, FPS } from "./constants.js";
import { YELLOW_CAR_IMAGE_URL } from "@bicpema/lib/components/car.js";
import { GROUND_IMAGE_URL } from "@bicpema/lib/components/ground.js";
import { loadImageSafely } from "../../../utils/load-assets.js";

/**
 * シミュレーションのスケッチを定義する。
 * @param p - p5インスタンス
 */
const sketch = (p: p5) => {
  const canvasController = new BicpemaCanvasController();

  let isSetupDone = false;

  /** キャンバスを生成し、初期設定を行う。 */
  p.setup = async () => {
    // 車・地面の画像を読み込む
    [state.carImage, state.groundImage] = await Promise.all([
      loadImageSafely(p, YELLOW_CAR_IMAGE_URL),
      loadImageSafely(p, GROUND_IMAGE_URL)
    ]);
    canvasController.createCanvas(p);
    elCreate(p);
    initValue(p);
    isSetupDone = true;
  };

  let isFirstDraw = true;

  /** 毎フレーム、車の状態を更新して描画し、表示中であればグラフを更新する。 */
  p.draw = () => {
    if (isFirstDraw) {
      isFirstDraw = false;
      hideLoadingSpinner();
    }

    p.background(255);
    const { car, graph } = state;
    if (car) {
      car.update(1 / FPS);
    }
    p.scale(p.width / V_W);

    const vH = (V_W * p.height) / p.width;
    const showMarkersCheckBox = state.showMarkersCheckBox?.elt as
      HTMLInputElement | undefined;
    const showMarkers = showMarkersCheckBox?.checked;

    if (car) {
      car.display(p, vH, {
        carImage: state.carImage ?? undefined,
        groundImage: state.groundImage ?? undefined,
        showMarkers
      });
    }

    if (state.graphVisible && graph) {
      graph.updateGraph();
    }
  };

  /** ウィンドウサイズの変更に合わせてキャンバスを再設定する。 */
  p.windowResized = () => {
    // 読み込み中はsetup()の完了より先に呼ばれることがある。
    // キャンバスやDOM要素はsetup()がそのときの画面サイズで用意するため、何もしない
    if (!isSetupDone) return;
    canvasController.resizeCanvas(p);
  };
};

new p5(sketch);
