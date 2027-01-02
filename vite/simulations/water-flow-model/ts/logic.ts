// logic.ts は水の流れの更新と、画面全体の描画を行うファイルです。

import type p5 from "p5";
import { placeOnCanvas } from "@bicpema/lib/canvas/canvas-overlay.js";
import { FONT_FAMILIES } from "@bicpema/lib/tokens/design-tokens.js";
import { drawCircuitDiagram } from "./circuit-diagram.js";
import { state } from "./state.js";
import { computeFlowedArea } from "./water-model.js";
import { drawWaterLabels } from "./water-scene.js";
import { drawWaterSolid } from "./water-solid.js";

/** 平行投影で描画する奥行きの範囲 */
const DEPTH_RANGE = 4000;

/** 立体を描くcanvasのピクセル密度。輪郭はアンチエイリアスで滑らかになる */
const SOLID_PIXEL_DENSITY = 1;

/** 文字と回路図のレイヤーの、ピクセル密度の上限 */
const MAX_PIXEL_DENSITY = 2;

/** 文字と回路図を描く2Dのレイヤー */
let labelLayer: p5.Graphics | null = null;

/**
 * canvasの大きさに合わせて、2Dのレイヤーと平行投影を用意する。
 * レイヤーをWEBGLのcanvasに合成すると毎フレームの転送が重いため、HTMLのcanvasとして重ねる。
 * @param p - p5インスタンス
 */
export function prepareProjection(p: p5): void {
  // 立体は画素数を抑えて描く。GPUのない端末でも操作が遅れないようにするため
  const labelDensity = Math.min(p.displayDensity(), MAX_PIXEL_DENSITY);
  p.pixelDensity(SOLID_PIXEL_DENSITY);

  const element = document.getElementById("labelCanvas") as HTMLCanvasElement;
  if (labelLayer) {
    labelLayer.resizeCanvas(p.width, p.height);
  } else {
    const container = element.parentElement;
    labelLayer = p.createGraphics(p.width, p.height, p.P2D, element);
    // p5がcanvasをbodyの直下へ移すため、位置の基準になる元の親に戻す
    container?.append(element);
  }
  labelLayer.pixelDensity(labelDensity);
  labelLayer.textFont(FONT_FAMILIES.body);
  element.style.display = "block";
  placeOnCanvas(
    (p.drawingContext as CanvasRenderingContext2D).canvas,
    element,
    { x: 0, y: 0, width: p.width, height: p.height },
    1
  );
  state.areLabelsStale = true;
  // 奥行きで大きさが変わらない平行投影にして、高低差を比べやすくする
  p.ortho(
    -p.width / 2,
    p.width / 2,
    -p.height / 2,
    p.height / 2,
    -DEPTH_RANGE,
    DEPTH_RANGE
  );
}

/**
 * 文字と回路図を、2Dのレイヤーに描画する。
 * @param layer - 2Dのレイヤー
 */
function drawLabels(layer: p5.Graphics): void {
  const { scale, offsetX, offsetY, water, circuit } = state.layout;
  layer.clear();
  layer.push();
  layer.translate(offsetX, offsetY);
  layer.scale(scale);

  layer.push();
  layer.translate(water.x, water.y);
  drawWaterLabels(layer);
  layer.pop();

  layer.push();
  layer.translate(circuit.x, circuit.y);
  layer.scale(circuit.scale);
  drawCircuitDiagram(layer);
  layer.pop();

  layer.pop();
}

/**
 * 電流に応じて水の流れを進める。
 * @param seconds - 進める時間 (s)
 */
export function updateFlow(seconds: number): void {
  state.water.streams.forEach(({ current }, i) => {
    state.flowedAreas[i] += computeFlowedArea(current, seconds);
  });
}

/**
 * 画面全体を描画する。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5): void {
  p.background(255);
  drawWaterSolid(p);

  // 文字は水が流れても変わらないため、表示内容が変わったときだけ描き直す
  if (labelLayer && state.areLabelsStale) {
    drawLabels(labelLayer);
    state.areLabelsStale = false;
  }
}
