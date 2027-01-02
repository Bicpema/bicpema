// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import { INITIAL_TRAVEL } from "./constants.js";
import type { WaveCondition } from "./physics.js";

/** シミュレーションの共有状態 */
export const state: WaveCondition & {
  /** 再生中ならtrue */
  isPlaying: boolean;
  /** 波の先端が、断面図の左端から進んだ道のり (m) */
  travel: number;
  /** 開始・一時停止ボタン */
  playPauseButton: p5.Element | null;
} = {
  amplitude: 0.6,
  wavelength: 40,
  blockWidth: 10,
  isPlaying: false,
  travel: INITIAL_TRAVEL,
  playPauseButton: null
};

/**
 * 断面図1つ分の、波とブロックの条件を返す。
 * @param hasBlocks - ブロックを置くならtrue
 * @returns 波とブロックの条件
 */
export function getCondition(hasBlocks: boolean): WaveCondition {
  const { amplitude, wavelength, blockWidth } = state;
  return { amplitude, wavelength, blockWidth: hasBlocks ? blockWidth : 0 };
}
