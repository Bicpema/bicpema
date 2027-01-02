// physics.ts は回路の計算（副作用のない純粋関数）をまとめるファイルです。

/** 光らせるもの */
export type Load = "bulb" | "led";

/** LEDに電流が流れ始める順方向の電圧 (V) */
export const LED_FORWARD_VOLTAGE = 2;

/**
 * 位相を時間の分だけ進める。周波数を途中で変えても波形が途切れないように、位相を積算する。
 * @param phase - 現在の位相 (rad)
 * @param frequency - 周波数 (Hz)
 * @param dt - 経過時間 (s)
 * @returns 0以上2π未満の位相 (rad)
 */
export function advancePhase(phase: number, frequency: number, dt: number) {
  return (phase + 2 * Math.PI * frequency * dt) % (2 * Math.PI);
}

/**
 * 交流の瞬間の電圧。v = V0 sin(位相)
 * @param maxVoltage - 電圧の最大値 V0 (V)
 * @param phase - 位相 (rad)
 * @returns 電圧 (V)
 */
export function calculateAcVoltage(maxVoltage: number, phase: number) {
  return maxVoltage * Math.sin(phase);
}

/**
 * 正弦波の交流の実効値。最大値の 1/√2 倍
 * @param maxValue - 最大値
 * @returns 実効値
 */
export function calculateEffectiveValue(maxValue: number) {
  return maxValue / Math.SQRT2;
}

/**
 * 回路を流れる電流。
 * 豆電球は抵抗として扱い、LEDは順方向の電圧が一定値を超えた分だけ電流を流す。
 * @param voltage - 電源の電圧 (V)。正のとき順方向
 * @param resistance - 豆電球の抵抗、またはLEDと直列の抵抗 (Ω)
 * @param load - 光らせるもの
 * @returns 電流 (A)。正のとき順方向
 */
export function calculateCurrent(
  voltage: number,
  resistance: number,
  load: Load
) {
  if (load === "bulb") return voltage / resistance;
  return Math.max(0, voltage - LED_FORWARD_VOLTAGE) / resistance;
}

/**
 * 光らせるものが消費する電力。
 * @param current - 電流 (A)
 * @param resistance - 抵抗 (Ω)
 * @param load - 光らせるもの
 * @returns 電力 (W)
 */
export function calculateLoadPower(
  current: number,
  resistance: number,
  load: Load
) {
  return load === "bulb"
    ? current ** 2 * resistance
    : current * LED_FORWARD_VOLTAGE;
}
