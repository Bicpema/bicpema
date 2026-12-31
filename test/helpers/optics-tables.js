/**
 * 光のシミュレーションが外部から読み込む表の代わりに使うデータ。
 * 値は、等色関数や光源の分布をガウス関数で近似したもの。
 */

import { MockTable } from "./simulation.js";

const WAVELENGTHS = Array.from({ length: 371 }, (_, i) => 380 + i);

/**
 * @param {number} center - 山の中心の波長（nm）
 * @param {number} width - 山の幅（nm）
 */
function peak(center, width) {
  return WAVELENGTHS.map((nm) => Math.exp(-(((nm - center) / width) ** 2)));
}

const COLOR_MATCHING = {
  "wave-length": WAVELENGTHS,
  "x(lambda)": peak(600, 50),
  "y(lambda)": peak(555, 50),
  "z(lambda)": peak(450, 30)
};

/**
 * セロハンの色を計算するシミュレーションの表を返す。p5のloadTable()の代わりに使う。
 * @param {string} url - 表のURL
 */
export function loadOpticsTable(url) {
  if (url.includes("cmf")) return new MockTable(COLOR_MATCHING);
  if (url.includes("data-d")) {
    // 波長が長いほど光路差が小さくなる分散
    return new MockTable({ d: WAVELENGTHS.map((nm) => 100 - (nm - 380) / 20) });
  }
  return new MockTable({ "optical-strength": WAVELENGTHS.map(() => 1) });
}
