// physics.ts は回路の計算を行うファイルです。p5とDOMには依存しません。

/** 回路の種類（抵抗1つ・直列・並列） */
export type CircuitType = "single" | "series" | "parallel";

/** 抵抗1つ分の状態 */
export interface ResistorState {
  /** 抵抗値 (Ω) */
  resistance: number;
  /** 抵抗にかかる電圧 (V) */
  voltage: number;
  /** 抵抗を流れる電流 (A) */
  current: number;
}

/** 回路全体の状態 */
export interface CircuitState {
  /** 合成抵抗 (Ω) */
  totalResistance: number;
  /** 電源を流れる電流 (A) */
  totalCurrent: number;
  /** 各抵抗の状態（R1、R2の順） */
  resistors: ResistorState[];
}

/**
 * 合成抵抗を求める。直列は R = R1 + R2、並列は 1/R = 1/R1 + 1/R2。
 * @param type - 回路の種類
 * @param r1 - 抵抗R1 (Ω)
 * @param r2 - 抵抗R2 (Ω)。抵抗1つの回路では使わない
 * @returns 合成抵抗 (Ω)
 */
export function computeTotalResistance(
  type: CircuitType,
  r1: number,
  r2: number
): number {
  if (type === "series") return r1 + r2;
  if (type === "parallel") return (r1 * r2) / (r1 + r2);
  return r1;
}

/**
 * 回路の各部の電流と電圧を、オームの法則 V = RI から求める。
 * @param type - 回路の種類
 * @param voltage - 電源の電圧 (V)
 * @param r1 - 抵抗R1 (Ω)
 * @param r2 - 抵抗R2 (Ω)。抵抗1つの回路では使わない
 * @returns 回路の状態
 */
export function solveCircuit(
  type: CircuitType,
  voltage: number,
  r1: number,
  r2: number
): CircuitState {
  const totalResistance = computeTotalResistance(type, r1, r2);
  const totalCurrent = voltage / totalResistance;
  const resistances = type === "single" ? [r1] : [r1, r2];
  return {
    totalResistance,
    totalCurrent,
    resistors: resistances.map((resistance) =>
      type === "series"
        ? {
            resistance,
            voltage: totalCurrent * resistance,
            current: totalCurrent
          }
        : { resistance, voltage, current: voltage / resistance }
    )
  };
}
