// input.ts は入力欄の値の検証専用のファイルです。

import type p5 from "p5";

/** 入力欄の許容範囲 */
export interface InputRange {
  /** 下限 */
  min: number;
  /** 上限 */
  max: number;
  /** 空欄や数値でない値を確定したときに使う値（省略時は下限） */
  fallback?: number;
}

/**
 * 入力中の値が、確定を待たずに反映できる範囲内の数値かを調べる。
 * 入力途中の値は範囲外になることがあるため、入力欄は書き換えない。
 * @param input - 入力欄
 * @param range - 許容範囲
 * @returns 範囲内ならその数値、そうでなければnull
 */
export function readValidValue(input: p5.Element, range: InputRange) {
  const value = parseFloat(String(input.value()));
  return value >= range.min && value <= range.max ? value : null;
}

/**
 * 確定した値を許容範囲内へ補正し、入力欄に反映する。
 * @param input - 入力欄
 * @param range - 許容範囲
 * @returns 補正後の値
 */
export function normalizeValue(input: p5.Element, range: InputRange) {
  const value = parseFloat(String(input.value()));
  const result = Number.isNaN(value)
    ? (range.fallback ?? range.min)
    : Math.min(Math.max(value, range.min), range.max);
  if (result !== value) input.value(result);
  return result;
}
