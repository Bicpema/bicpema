// state.ts はシミュレーションの共有可変状態を管理するファイルです。

import {
  INITIAL_RESISTANCE_1,
  INITIAL_RESISTANCE_2,
  VOLTAGE
} from "./constants.js";
import { computeLayout } from "./layout.js";
import { solveCircuit, type CircuitType } from "./physics.js";
import { buildWaterModel } from "./water-model.js";

/** 設定の初期値 */
const INITIAL_SETTINGS: {
  circuitType: CircuitType;
  voltage: number;
  resistance1: number;
  resistance2: number;
} = {
  circuitType: "single",
  voltage: VOLTAGE.initial,
  resistance1: INITIAL_RESISTANCE_1,
  resistance2: INITIAL_RESISTANCE_2
};

/**
 * 設定から、回路の状態と水流モデルの形を求める。
 * @param settings - 設定
 * @returns 回路の状態と水流モデルの形
 */
function createModel({
  circuitType,
  voltage,
  resistance1,
  resistance2
}: typeof INITIAL_SETTINGS) {
  const circuit = solveCircuit(circuitType, voltage, resistance1, resistance2);
  return { circuit, water: buildWaterModel(circuitType, voltage, circuit) };
}

/** シミュレーションの共有状態 */
export const state = {
  ...INITIAL_SETTINGS,
  ...createModel(INITIAL_SETTINGS),
  /** 水が流れているか */
  isRunning: false,
  /** 流れごとの、これまでに流れた水の面積 */
  flowedAreas: [0, 0, 0],
  /** 画面の配置 */
  layout: computeLayout(1000, 562.5)
};

/** 設定の変更を、回路の状態と水流モデルの形に反映する。 */
export function refreshModel(): void {
  Object.assign(state, createModel(state));
}

/** 設定と水の流れを初期状態に戻す。 */
export function resetState(): void {
  Object.assign(state, INITIAL_SETTINGS, {
    isRunning: false,
    flowedAreas: [0, 0, 0]
  });
  refreshModel();
}
