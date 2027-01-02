// loop.ts は描画ループの停止と再開を管理するファイルです。

import type p5 from "p5";
import { state } from "./state.js";

/**
 * 再生中は描画ループを動かし、停止中はループを止めて1回だけ描き直す。
 * 再生状態や表示内容を変える処理の最後に呼ぶ。
 * @param p - p5インスタンス
 */
export function syncLoop(p: p5): void {
  state.areLabelsStale = true;
  if (state.isRunning) {
    p.loop();
    return;
  }
  p.noLoop();
  void p.redraw();
}
