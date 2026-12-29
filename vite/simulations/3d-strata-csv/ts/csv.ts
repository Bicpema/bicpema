// csv.tsは地層データのCSVの解析を管理するファイルです。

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
