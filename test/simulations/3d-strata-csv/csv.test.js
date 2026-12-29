import { describe, it, expect } from "vitest";
import {
  parseStrataCsv,
  validateStrataCsv
} from "../../../vite/simulations/3d-strata-csv/ts/csv.js";

const HEADER = "地点名,y方向,x方向,上端,下端,岩相";

describe("parseStrataCsv", () => {
  it("地点名が空の行は直前の地点の地層にし、末尾に改行がなくても最終行を読む", () => {
    const places = parseStrataCsv(
      `${HEADER}\r\nA,35,139,0,5,砂岩層\r\n,,,5,12,泥岩層\r\nB,36,140,0,8,れき岩層`
    );

    expect(places).toEqual([
      {
        name: "A",
        y: 35,
        x: 139,
        layers: [
          [0, 5, "砂岩層"],
          [5, 12, "泥岩層"]
        ]
      },
      { name: "B", y: 36, x: 140, layers: [[0, 8, "れき岩層"]] }
    ]);
  });

  it("空行・列が足りない行・深さが数値でない行は読み飛ばす", () => {
    const places = parseStrataCsv(
      `${HEADER}\n\nA,35,139,0,5,砂岩層\n,,,5\n,,,x,12,泥岩層\n\n`
    );

    expect(places[0].layers).toEqual([[0, 5, "砂岩層"]]);
  });

  it.each(["", HEADER, `${HEADER}\n,,,0,5,砂岩層`])(
    "地点がないCSVは空の一覧になる: %j",
    (text) => {
      expect(parseStrataCsv(text)).toEqual([]);
    }
  );
});

describe("validateStrataCsv", () => {
  it("取り込める内容ならnullを返す", () => {
    const places = parseStrataCsv(`${HEADER}\nA,35,139,-5,0,砂岩層`);

    expect(validateStrataCsv(places)).toBeNull();
  });

  it.each([
    ["", "地点のデータがありません"],
    ["A,abc,139,0,5,砂岩層", "y方向・x方向"],
    ["A,35,,0,5,砂岩層", "y方向・x方向"],
    ["A,35,2000000,0,5,砂岩層", "y方向・x方向"],
    ["A,35,139,0,20000,砂岩層", "深さは"],
    ["A,35,139,8,5,砂岩層", "上端の深さが下端の深さより大きい"]
  ])("不正な行「%s」は理由を返す", (row, message) => {
    const places = parseStrataCsv(`${HEADER}\n${row}`);

    expect(validateStrataCsv(places)).toContain(message);
  });
});
