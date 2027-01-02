// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import type { Load } from "./physics.js";

/** 直流・交流それぞれの回路の、ある瞬間の状態 */
export interface CircuitState {
  /** 電源の電圧 (V) */
  voltage: number;
  /** 電流 (A) */
  current: number;
  /** 導線に沿った電子の移動量（仮想座標） */
  electronOffset: number;
}

/** シミュレーションの共有状態 */
export const state: {
  /** 再生中ならtrue */
  isPlaying: boolean;
  /** 経過時間 (s) */
  time: number;
  /** 交流の位相 (rad) */
  phase: number;
  /** 直流の電圧 (V) */
  dcVoltage: number;
  /** 交流の電圧の最大値 (V) */
  acMaxVoltage: number;
  /** 交流の周波数 (Hz) */
  frequency: number;
  /** 抵抗 (Ω) */
  resistance: number;
  /** 光らせるもの */
  load: Load;
  /** 電子を表示するならtrue */
  showsElectrons: boolean;
  /** 直流回路 */
  dc: CircuitState;
  /** 交流回路 */
  ac: CircuitState;
  /** グラフをcanvasの下に並べるならtrue（縦長の画面） */
  isGraphStacked: boolean;
  /** 開始・一時停止ボタン */
  playPauseButton: p5.Element | null;
} = {
  isPlaying: false,
  time: 0,
  phase: 0,
  dcVoltage: 5,
  acMaxVoltage: 5,
  frequency: 0.5,
  resistance: 10,
  load: "bulb",
  showsElectrons: true,
  dc: { voltage: 0, current: 0, electronOffset: 0 },
  ac: { voltage: 0, current: 0, electronOffset: 0 },
  isGraphStacked: false,
  playPauseButton: null
};
