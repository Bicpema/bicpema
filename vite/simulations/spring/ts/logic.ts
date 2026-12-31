// logic.tsはシミュレーションの描画処理と物理更新専用のファイルです。

import type p5 from "p5";
import { state, FPS } from "./state.js";
import { addGraphPoint } from "./graph.js";

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);
  state.spring1!.draw(p);
  state.spring2!.draw(p);
  if (state.clickedCount === true) {
    state.count++;
    if (state.count % 6 === 0) {
      addGraphPoint(state.count / FPS, [
        p.height / 4 - state.spring1!.posy,
        p.height / 4 - state.spring2!.posy
      ]);
    }
  }
  p.line(0, p.height / 2, p.width, p.height / 2);
}
