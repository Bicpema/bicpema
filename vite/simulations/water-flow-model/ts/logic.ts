// logic.ts は水の流れの更新と、画面全体の描画を行うファイルです。

import type p5 from "p5";
import { drawCircuitDiagram } from "./circuit-diagram.js";
import { state } from "./state.js";
import { computeFlowedArea } from "./water-model.js";
import { drawWaterModel } from "./water-scene.js";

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
  const { scale, offsetX, offsetY, water, circuit } = state.layout;
  p.background(255);
  p.push();
  p.translate(offsetX, offsetY);
  p.scale(scale);

  p.push();
  p.translate(water.x, water.y);
  drawWaterModel(p);
  p.pop();

  p.push();
  p.translate(circuit.x, circuit.y);
  p.scale(circuit.scale);
  drawCircuitDiagram(p);
  p.pop();

  p.pop();
}
