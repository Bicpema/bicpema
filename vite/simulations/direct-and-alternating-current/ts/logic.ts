// logic.ts はシミュレーションの状態を時間とともに進めるファイルです。

import {
  advancePhase,
  calculateAcVoltage,
  calculateCurrent
} from "./physics.js";
import { state, type CircuitState } from "./state.js";

/** 1 Aの電流が流れているときに電子が動く速さ（仮想座標/s）。実際の速さではなく、見やすさで決めた値 */
const ELECTRON_SPEED_PER_AMPERE = 120;

/** 現在の設定と位相から、両方の回路の電圧と電流を求める。 */
export function updateCircuits() {
  const { dc, ac, resistance, load } = state;
  dc.voltage = state.dcVoltage;
  ac.voltage = calculateAcVoltage(state.acMaxVoltage, state.phase);
  for (const circuit of [dc, ac]) {
    circuit.current = calculateCurrent(circuit.voltage, resistance, load);
  }
}

/**
 * 電子を電流と逆向きに動かす。
 * @param circuit - 回路
 * @param dt - 経過時間 (s)
 */
function moveElectrons(circuit: CircuitState, dt: number) {
  circuit.electronOffset -= circuit.current * ELECTRON_SPEED_PER_AMPERE * dt;
}

/**
 * 時間を進める。
 * @param dt - 経過時間 (s)
 */
export function advance(dt: number) {
  state.time += dt;
  state.phase = advancePhase(state.phase, state.frequency, dt);
  updateCircuits();
  moveElectrons(state.dc, dt);
  moveElectrons(state.ac, dt);
}

/** 設定を変えずに、時間を最初に戻して停止する。 */
export function resetTime() {
  state.isPlaying = false;
  state.time = 0;
  state.phase = 0;
  state.dc.electronOffset = 0;
  state.ac.electronOffset = 0;
  updateCircuits();
}
