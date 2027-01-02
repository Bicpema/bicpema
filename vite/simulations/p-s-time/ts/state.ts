// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type { PsTimeGraph } from "./graph.js";
import type { Position } from "./physics.js";

/** シミュレーションの共有状態 */
export const state: {
  /** 各観測点の位置 (km) */
  stations: Position[];
  /** 粒子の動きを拡大して表示する観測点の番号 */
  selectedIndex: number;
  /** ドラッグしている観測点の番号。ドラッグしていなければnull */
  draggingIndex: number | null;
  /** P波の速さ (km/s) */
  pSpeed: number;
  /** S波の速さ (km/s) */
  sSpeed: number;
  /** 再生速度（実際の速さに対する倍率） */
  playbackRate: number;
  /** 地震発生からの時間 (秒) */
  time: number;
  /** 再生中か */
  isPlaying: boolean;
  /** グラフを表示しているか */
  graphVisible: boolean;
  /** 震源距離とP-S時間のグラフ */
  graph: PsTimeGraph | null;
  /** 開始/一時停止ボタン（p5.Elementインスタンス） */
  playPauseButton: any;
  /** グラフ表示トグルボタン（p5.Elementインスタンス） */
  graphToggleButton: any;
} = {
  // 震源距離が約50・100・150 kmになる地表の位置
  stations: [
    { x: 60, depth: 0 },
    { x: 115.4, depth: 0 },
    { x: 167, depth: 0 }
  ],
  selectedIndex: 0,
  draggingIndex: null,
  pSpeed: 7,
  sSpeed: 3.5,
  playbackRate: 5,
  time: 0,
  isPlaying: false,
  graphVisible: false,
  graph: null,
  playPauseButton: null,
  graphToggleButton: null
};
