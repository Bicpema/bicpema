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

/** 入力欄ごとの、最後に有効だった値 */
const lastValidValues = new WeakMap<object, number>();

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
 * 計算に使う値を読み取る。入力途中の無効な値は使わず、直前の有効な値を返す。
 * @param input - 入力欄
 * @param range - 許容範囲
 * @returns 計算に使う値
 */
export function readValue(input: p5.Element, range: InputRange) {
  const key: object = input.elt ?? input;
  const value = readValidValue(input, range);
  if (value === null) {
    return lastValidValues.get(key) ?? range.fallback ?? range.min;
  }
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
  const result = Number.isNaN(value)
    ? (range.fallback ?? range.min)
    : Math.min(Math.max(value, range.min), range.max);
  if (result !== value) input.value(result);
  return result;
}

/**
 * 大小関係のある2つの入力欄を補正する。
 * 両方を許容範囲内へ補正したうえで、差が足りない場合は編集していない側を動かす。
 * @param lowerInput - 小さい側の入力欄
 * @param upperInput - 大きい側の入力欄
 * @param edited - 編集した側
 * @param range - 許容範囲
 * @param gap - 最低限必要な差
 */
export function normalizeOrderedPair(
  lowerInput: p5.Element,
  upperInput: p5.Element,
  edited: "lower" | "upper",
  range: InputRange,
  gap = 0
) {
  let lower = normalizeValue(lowerInput, range);
  let upper = normalizeValue(upperInput, range);
  if (upper - lower >= gap) return;
  if (edited === "lower") {
    upper = Math.min(lower + gap, range.max);
    lower = upper - gap;
  } else {
    lower = Math.max(upper - gap, range.min);
    upper = lower + gap;
  }
  lowerInput.value(lower);
  upperInput.value(upper);
}
