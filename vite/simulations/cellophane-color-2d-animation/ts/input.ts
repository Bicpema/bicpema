// input.ts は入力欄の値の検証専用のファイルです。

import type p5 from "p5";

/** 入力欄の許容範囲 */
export interface InputRange {
  /** 下限 */
  min: number;
  /** 上限 */
  max: number;
  /** 入力欄を生成したときの値 */
  initial: number;
  /** 空欄や数値でない値を確定したときに使う値（省略時は下限） */
  fallback?: number;
  /** 整数だけを受け付けるかどうか */
  integer?: boolean;
}

/** 入力欄ごとの、最後に有効だった値 */
const lastValidValues = new WeakMap<object, number>();

/**
 * 計算に使う値を読み取る。入力途中の無効な値は使わず、直前の有効な値を返す。
 * 入力欄は書き換えない。
 * @param input - 入力欄
 * @param range - 許容範囲
 * @returns 計算に使う値
 */
export function readValue(input: p5.Element, range: InputRange) {
  const key: object = input.elt ?? input;
  const value = parseFloat(String(input.value()));
  const isValid =
    value >= range.min &&
    value <= range.max &&
    (!range.integer || Number.isInteger(value));
  if (!isValid) return lastValidValues.get(key) ?? range.initial;
  lastValidValues.set(key, value);
  return value;
}

/**
 * 確定した値を許容範囲内へ補正し、入力欄に反映する。
 * @param input - 入力欄
 * @param range - 許容範囲
 * @returns 補正後の値
 */
export function normalizeValue(input: p5.Element, range: InputRange) {
  const value = parseFloat(String(input.value()));
  let result = Number.isNaN(value)
    ? (range.fallback ?? range.min)
    : Math.min(Math.max(value, range.min), range.max);
  if (range.integer) result = Math.trunc(result);
  if (result !== value) input.value(result);
  return result;
}
