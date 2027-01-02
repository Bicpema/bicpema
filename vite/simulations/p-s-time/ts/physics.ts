// physics.ts は、p5とDOMに依存しない物理計算を定義するファイルです。

import {
  DURATION_MARGIN,
  DURATION_STEP,
  P_AMPLITUDE,
  P_DECAY_TIME,
  S_AMPLITUDE,
  S_DECAY_TIME,
  WAVE_FREQUENCY
} from "./constants.js";

/** P波とS波の速さ (km/s) */
export interface WaveSpeeds {
  /** P波の速さ */
  pSpeed: number;
  /** S波の速さ */
  sSpeed: number;
}

/** 断面図の中の位置 (km) */
export interface Position {
  /** 断面図の左端からの水平方向の距離 */
  x: number;
  /** 地表からの深さ */
  depth: number;
}

/**
 * 震源から観測点までの直線距離（震源距離）を計算する。
 * @param hypocenter - 震源の位置
 * @param station - 観測点の位置
 * @returns 震源距離 (km)
 */
export function calculateDistance(hypocenter: Position, station: Position) {
  return Math.hypot(station.x - hypocenter.x, station.depth - hypocenter.depth);
}

/**
 * 波が観測点に到着する時刻を計算する。
 * @param distance - 震源距離 (km)
 * @param speed - 波の速さ (km/s)
 * @returns 地震発生から到着までの時間 (秒)
 */
export function calculateArrivalTime(distance: number, speed: number) {
  return distance / speed;
}

/**
 * P波とS波の到着時刻の差（P-S時間）を計算する。
 * @param distance - 震源距離 (km)
 * @param speeds - P波とS波の速さ
 * @returns P-S時間 (秒)
 */
export function calculatePsTime(
  distance: number,
  { pSpeed, sSpeed }: WaveSpeeds
) {
  return (
    calculateArrivalTime(distance, sSpeed) -
    calculateArrivalTime(distance, pSpeed)
  );
}

/**
 * 波が到着してからの時間に応じた変位を計算する。
 * 到着した瞬間に揺れ始め、時間とともに減衰する。
 * @param elapsed - 到着してからの時間 (秒)
 * @param amplitude - 振幅
 * @param decayTime - 減衰の時定数 (秒)
 * @returns 変位。到着前は0
 */
function calculateDisplacement(
  elapsed: number,
  amplitude: number,
  decayTime: number
) {
  if (elapsed <= 0) return 0;
  return (
    amplitude *
    Math.exp(-elapsed / decayTime) *
    Math.sin(2 * Math.PI * WAVE_FREQUENCY * elapsed)
  );
}

/**
 * P波による変位を計算する。
 * @param distance - 震源距離 (km)
 * @param time - 地震発生からの時間 (秒)
 * @param pSpeed - P波の速さ (km/s)
 * @returns 変位。波の進行方向を正とする
 */
export function calculatePDisplacement(
  distance: number,
  time: number,
  pSpeed: number
) {
  return calculateDisplacement(
    time - calculateArrivalTime(distance, pSpeed),
    P_AMPLITUDE,
    P_DECAY_TIME
  );
}

/** P波のひずみを求めるときの、2点間の距離 (km) */
const STRAIN_STEP = 0.1;

/**
 * P波による粒子の間隔の変化（ひずみ）を計算する。
 * @param distance - 震源距離 (km)
 * @param time - 地震発生からの時間 (秒)
 * @param pSpeed - P波の速さ (km/s)
 * @returns 距離1 kmあたりの変位の変化。負なら密、正なら疎
 */
export function calculatePStrain(
  distance: number,
  time: number,
  pSpeed: number
) {
  const half = STRAIN_STEP / 2;
  return (
    (calculatePDisplacement(distance + half, time, pSpeed) -
      calculatePDisplacement(distance - half, time, pSpeed)) /
    STRAIN_STEP
  );
}

/**
 * S波による変位を計算する。
 * @param distance - 震源距離 (km)
 * @param time - 地震発生からの時間 (秒)
 * @param sSpeed - S波の速さ (km/s)
 * @returns 変位。波の進行方向に垂直な向きを正とする
 */
export function calculateSDisplacement(
  distance: number,
  time: number,
  sSpeed: number
) {
  return calculateDisplacement(
    time - calculateArrivalTime(distance, sSpeed),
    S_AMPLITUDE,
    S_DECAY_TIME
  );
}

/**
 * 地震計が記録する揺れを計算する。P波とS波の揺れを足し合わせた模式的な波形とする。
 * @param distance - 震源距離 (km)
 * @param time - 地震発生からの時間 (秒)
 * @param speeds - P波とS波の速さ
 * @returns 地震計の振れ
 */
export function calculateSeismogram(
  distance: number,
  time: number,
  { pSpeed, sSpeed }: WaveSpeeds
) {
  return (
    calculatePDisplacement(distance, time, pSpeed) +
    calculateSDisplacement(distance, time, sSpeed)
  );
}

/**
 * 再生を終える時刻を計算する。最も遠い観測点にS波が到着し、揺れを確認できる時刻とする。
 * @param distances - 各観測点の震源距離 (km)
 * @param sSpeed - S波の速さ (km/s)
 * @returns 再生を終える時刻 (秒)
 */
export function calculateDuration(
  distances: readonly number[],
  sSpeed: number
) {
  const lastArrival = calculateArrivalTime(Math.max(...distances), sSpeed);
  return (
    Math.ceil((lastArrival + DURATION_MARGIN) / DURATION_STEP) * DURATION_STEP
  );
}
