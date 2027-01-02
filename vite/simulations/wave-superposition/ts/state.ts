// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import { INITIAL_OBSERVER, WATER_W } from "./constants.js";
import type { WaveSettings, WaveView } from "./physics.js";

/** シミュレーションの共有状態 */
export const state = {
  /** 波の設定。起動時に index.html のスライダーの値で上書きする */
  settings: {
    amplitude1: 1.5,
    amplitude2: 1.5,
    wavelength: 8,
    frequency: 0.5,
    separation: 20
  } satisfies WaveSettings,
  /** 表示する波 */
  view: "sum" as WaveView,
  /** 観測点の位置（水面の中央からの距離、cm） */
  observer: { ...INITIAL_OBSERVER },
  /** 観測点をドラッグしているか */
  isDragging: false,
  /** 波源が振動を始めてからの時間 (s) */
  time: 0,
  /** 再生中か */
  isPlaying: false,
  /** 水面の幅（仮想座標）。グラフを下に並べる画面では、canvasの幅いっぱいになる */
  waterWidth: WATER_W,
  /** 水面の変位を色で表した画像（幅が変わったときだけ作り直す） */
  waterImage: null as p5.Image | null,
  /** 開始・一時停止ボタン */
  playPauseButton: null as p5.Element | null
};
