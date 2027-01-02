// loop.ts は時刻の更新と、描画ループの停止・再開を管理するファイルです。

import type p5 from "p5";
import { MAX_FRAME_TIME } from "./constants.js";
import { updatePlayButton } from "./element-function.js";
import { calculateDuration } from "./physics.js";
import { state } from "./state.js";
import { getDistances } from "./station.js";

/**
 * 再生中は描画ループを動かし、停止中はループを止めて1回だけ描き直す。
 * 再生状態や表示内容を変える処理の最後に呼ぶ。
 * @param p - p5インスタンス
 */
export function syncLoop(p: p5) {
  if (state.isPlaying) {
    p.loop();
    return;
  }
  p.noLoop();
  void p.redraw();
}

/**
 * 再生中の場合に、再生速度に応じて時刻を進める。終わりの時刻に達したら再生を止める。
 * @param frameTime - 前のフレームからの実時間 (秒)
 */
export function advanceTime(frameTime: number) {
  if (!state.isPlaying) return;
  const duration = calculateDuration(getDistances(), state.sSpeed);
  state.time += Math.min(frameTime, MAX_FRAME_TIME) * state.playbackRate;
  if (state.time >= duration) {
    state.time = duration;
    state.isPlaying = false;
    updatePlayButton();
  }
}
