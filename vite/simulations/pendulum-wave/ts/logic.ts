// logic.tsはシミュレーションの描画処理と物理更新専用のファイルです。

import type p5 from "p5";
import { state } from "./state.js";
import { FPS, TIME_LABEL_X, TIME_LABEL_Y } from "./constants.js";

/**
 * シミュレーションの描画と物理更新を行う。
 * @param p - p5インスタンス
 */
export function drawSimulation(p: p5) {
  p.background(255);

  for (let i = 0; i < state.balls.length; i++) {
    state.balls[i].move(p);
    state.balls[i].display(p);
  }

  state.count++;
  p.text(p.nf(state.count / FPS, 1, 2) + "s", TIME_LABEL_X, TIME_LABEL_Y);
}
