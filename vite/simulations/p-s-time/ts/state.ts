// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type { PsTimeGraph } from "./graph.js";

/** シミュレーションの共有状態 */
export const state: {
  /** 各観測点の震源距離 (km) */
  distances: number[];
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
  distances: [50, 100, 150],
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
