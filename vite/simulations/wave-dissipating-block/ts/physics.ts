// physics.ts は波の計算をまとめるファイルです。p5とDOMには依存しません。

import { SEA_LENGTH, WATER_DEPTH } from "./constants.js";

/** 重力加速度 (m/s²) */
const GRAVITY = 9.8;
/** 海水の密度 (kg/m³) */
const SEAWATER_DENSITY = 1030;
/**
 * ブロックの区間を1波長分進む間の、振幅の減衰の強さ。振幅はe^(-この値)倍になる。
 * 実測値ではなく、幅と波長による違いが見やすいように決めた値
 */
const ATTENUATION_PER_WAVELENGTH = 2.5;

/** 波とブロックの条件 */
export interface WaveCondition {
  /** 沖から来る波の振幅 (m) */
  amplitude: number;
  /** 波長 (m) */
  wavelength: number;
  /** 護岸の前に置いたブロックの区間の幅 (m)。0ならブロックなし */
  blockWidth: number;
}

/**
 * 波が進む速さを、水深と波長から求める。
 * @param wavelength - 波長 (m)
 * @returns 速さ (m/s)
 */
export function calculateWaveSpeed(wavelength: number): number {
  const k = (2 * Math.PI) / wavelength;
  return Math.sqrt((GRAVITY / k) * Math.tanh(k * WATER_DEPTH));
}

/**
 * ブロックの区間を進んだ後の振幅が、進む前の何倍になるかを求める。
 * @param distance - ブロックの区間を進んだ距離 (m)
 * @param wavelength - 波長 (m)
 * @returns 振幅の比（0〜1）
 */
export function calculateAttenuation(
  distance: number,
  wavelength: number
): number {
  return Math.exp((-ATTENUATION_PER_WAVELENGTH * distance) / wavelength);
}

/**
 * 沖へ戻る反射波の振幅が、入射波の何倍になるかを求める。
 * 護岸では弱まらずに反射し、ブロックの区間を往復する間に弱まるものとする。
 * @param condition - 波とブロックの条件
 * @returns 振幅の比（0〜1）
 */
export function calculateReflectionRatio({
  wavelength,
  blockWidth
}: Pick<WaveCondition, "wavelength" | "blockWidth">): number {
  return calculateAttenuation(2 * blockWidth, wavelength);
}

/**
 * 波のエネルギー（海面1 m²あたり）を求める。
 * @param amplitude - 振幅 (m)
 * @returns エネルギー (kJ/m²)
 */
export function calculateWaveEnergy(amplitude: number): number {
  return (SEAWATER_DENSITY * GRAVITY * amplitude ** 2) / 2 / 1000;
}

/**
 * 失われた波のエネルギーが、入射波のエネルギーに占める割合を求める。
 * @param reflectionRatio - 入射波に対する反射波の振幅の比
 * @returns 割合（0〜1）
 */
export function calculateLossRate(reflectionRatio: number): number {
  return 1 - reflectionRatio ** 2;
}

/**
 * 海面の変位を求める。沖から来る波と、護岸で反射した波の変位の和になる。
 * @param x - 断面図の左端からの距離 (m)
 * @param travel - 波の先端が、断面図の左端から進んだ道のり (m)
 * @param condition - 波とブロックの条件
 * @returns 静かな海面からの高さ (m)
 */
export function calculateDisplacement(
  x: number,
  travel: number,
  { amplitude, wavelength, blockWidth }: WaveCondition
): number {
  const k = (2 * Math.PI) / wavelength;
  /** 沖から来る波が、ブロックの区間に入ってから進んだ距離 */
  const depth = Math.max(0, x - (SEA_LENGTH - blockWidth));
  const incidentPath = x;
  const reflectedPath = 2 * SEA_LENGTH - x;
  let displacement = 0;
  if (travel > incidentPath) {
    displacement +=
      calculateAttenuation(depth, wavelength) *
      Math.sin(k * (travel - incidentPath));
  }
  if (travel > reflectedPath) {
    displacement +=
      calculateAttenuation(2 * blockWidth - depth, wavelength) *
      Math.sin(k * (travel - reflectedPath));
  }
  return amplitude * displacement;
}
