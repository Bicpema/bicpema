// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import type p5 from "p5";
import {
  ADD_POSITIONS,
  DEFAULT_STRENGTH,
  INITIAL_COMPASS
} from "./constants.js";
import type { FieldLine, Magnet } from "./physics.js";

/** ドラッグしている対象 */
export interface Drag {
  /** 棒磁石の移動、棒磁石の回転、方位磁針の移動のいずれか */
  target: "magnet" | "handle" | "compass";
  /** つかんだ位置から、対象の中心までのずれ */
  offsetX: number;
  offsetY: number;
}

/** 描画で使う色（setup で一度だけ生成する） */
export interface Palette {
  north: p5.Color;
  south: p5.Color;
  line: p5.Color;
}

/**
 * 初期状態の棒磁石を作る。
 * @returns 棒磁石
 */
export function createInitialMagnets(): Magnet[] {
  return [{ ...ADD_POSITIONS[0], angle: 0, strength: DEFAULT_STRENGTH }];
}

/** シミュレーションの共有状態 */
export const state = {
  /** 配置した棒磁石。後ろにあるものほど手前に描く */
  magnets: createInitialMagnets(),
  /** 選択中の棒磁石 */
  selected: 0,
  /** 方位磁針の位置 */
  compass: { ...INITIAL_COMPASS },
  /** 方位磁針のN極が指す向き（度） */
  compassAngle: 0,
  /** 磁力線を表示するか */
  showFieldLines: true,
  /** 磁力線（棒磁石が変わったときだけ計算し直す） */
  fieldLines: [] as FieldLine[],
  /** ドラッグしている対象（ドラッグしていなければ null） */
  drag: null as Drag | null,
  /** 磁場の再計算が必要か */
  fieldDirty: true,
  /** 再描画が必要か */
  dirty: true,
  /** 色（setup で生成するまでは null） */
  colors: null as Palette | null
};
