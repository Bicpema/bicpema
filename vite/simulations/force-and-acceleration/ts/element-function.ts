// element-function.jsは仮想DOMメソッド管理専用のファイルです。

import { state } from "./state.js";
import { MIN_MASS_INPUT, MAX_MASS_INPUT } from "./constants.js";

/**
 * 質量入力が変更されたときの処理
 */
export function onMassChange() {
  // elementSelectInit()で取得済みのため呼び出し時点でnullになりえない
  let m = parseFloat(String(state.massInput!.value()));
  if (Number.isNaN(m) || m < MIN_MASS_INPUT) {
    m = MIN_MASS_INPUT;
    state.massInput!.value(MIN_MASS_INPUT);
  } else if (m > MAX_MASS_INPUT) {
    m = MAX_MASS_INPUT;
    state.massInput!.value(MAX_MASS_INPUT);
  }
  state.cart!.mass = m;
  state.cart!.reset();
}

/**
 * リセットボタンが押されたときの処理
 */
export function onReset() {
  state.cart!.reset();
}

/**
 * 最大値をクリアする処理
 */
export function onClearMax() {
  if (!state.cart) return;
  state.cart.maxForce = 0;
  state.cart.maxAcceleration = 0;
  // 最大値発生時の質量は現在の質量にリセット
  state.cart.massAtMaxForce = state.cart.mass;
  state.cart.massAtMaxAcceleration = state.cart.mass;
}

/**
 * 入力中の値が、確定を待たずに反映できる範囲内の数値かを返す。
 * 入力途中の値は範囲外になることがあるため、入力欄は書き換えない。
 * @param value - 入力欄の値
 * @param min - 下限
 * @param max - 上限
 * @returns 範囲内の数値ならtrue
 */
function isInRange(value: unknown, min: number, max: number) {
  const number = parseFloat(String(value));
  return number >= min && number <= max;
}

/**
 * 質量の入力中の処理。範囲内の値だけを反映する。
 */
export function onMassInput() {
  if (isInRange(state.massInput!.value(), MIN_MASS_INPUT, MAX_MASS_INPUT)) {
    onMassChange();
  }
}
