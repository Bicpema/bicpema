// csv.tsは地層データのCSVの解析を管理するファイルです。

import type { InputRange } from "./input.js";
import { COORDINATE_RANGE, DEPTH_RANGE } from "./constants.js";

/** CSVから読み込んだ1地点分のデータ */
export type CsvPlace = {
  name: string;
  y: number;
  x: number;
  /** 地層ごとの [上端の深さ, 下端の深さ, 岩相の種類] */
  layers: [number, number, string][];
};

/**
 * 地層データのCSVを地点ごとに分ける。1行目は見出しとして読み飛ばす。
 * 地点名が空の行は、直前の地点の地層として扱う。
 * 空行、深さが数値でない行、地点が決まらない行は読み飛ばす。
 * @param csvText - CSVファイルの内容
 * @returns 地点の一覧（出現順）
 */
export function parseStrataCsv(csvText: string) {
  const places: CsvPlace[] = [];
  let current: CsvPlace | undefined;
  const rows = csvText.replace(/\r/g, "").split("\n").slice(1);
  for (const row of rows) {
    const [name = "", y, x, top, bottom, kind = ""] = row.split(",");
    if (name !== "") {
      current = places.find((place) => place.name === name);
      if (!current) {
        current = { name, y: parseFloat(y), x: parseFloat(x), layers: [] };
        places.push(current);
      }
    }
    const depth = [parseFloat(top), parseFloat(bottom)];
    if (current && depth.every(Number.isFinite)) {
      current.layers.push([depth[0], depth[1], kind]);
    }
  }
  return places;
}

/**
 * 解析した地層データに、取り込めない値がないかを調べる。
 * @param places - 地点の一覧
 * @returns 取り込めない理由（問題がなければnull）
 */
export function validateStrataCsv(places: CsvPlace[]) {
  if (places.length === 0) return "地点のデータがありません。";
  /** 値が許容範囲内の数値かを返す。 */
  const isInRange = (value: number, range: InputRange) =>
    value >= range.min && value <= range.max;
  for (const { name, y, x, layers } of places) {
    if (![y, x].every((value) => isInRange(value, COORDINATE_RANGE))) {
      return `地点「${name}」のy方向・x方向は${COORDINATE_RANGE.min}〜${COORDINATE_RANGE.max}の数値にしてください。`;
    }
    for (const [top, bottom] of layers) {
      if (!isInRange(top, DEPTH_RANGE) || !isInRange(bottom, DEPTH_RANGE)) {
        return `地点「${name}」の深さは${DEPTH_RANGE.min}〜${DEPTH_RANGE.max}にしてください。`;
      }
      if (top > bottom) {
        return `地点「${name}」に、上端の深さが下端の深さより大きい地層があります。`;
      }
    }
  }
  return null;
}
