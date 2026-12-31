// logic.tsはシミュレーションの描画処理と物理更新専用のファイルです。

import type p5 from "p5";
import { state, FPS } from "./state.js";
import { addGraphPoint } from "./graph.js";
import { computeLayout } from "./layout.js";

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  const layout = computeLayout(p.height, [
    state.spring1!.amplitude,
    state.spring2!.amplitude
  ]);
  state.spring1!.draw(p, layout);
  state.spring2!.draw(p, layout);
  if (state.clickedCount === true) {
    state.count++;
    if (state.count % 6 === 0) {
      addGraphPoint(state.count / FPS, [
        -state.spring1!.displacement,
        -state.spring2!.displacement
      ]);
    }
  }
  p.line(0, layout.sectionHeight, p.width, layout.sectionHeight);
}
