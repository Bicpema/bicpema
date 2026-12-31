import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawWebglText } from "@bicpema/lib/components/webgl-text.js";
import { drawSimulation } from "../../../vite/simulations/3d-strata/ts/logic.js";
import { state } from "../../../vite/simulations/3d-strata/ts/state.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/webgl-text.js", () => ({
  drawWebglText: vi.fn()
}));

/** 地点の選択欄と地層の選択欄の値 */
const selects = new Map();
let rowCount = 0;
let modalHidden = true;

/**
 * 地点データを作る。
 * @param {string} name - 地点名
 * @param {string} x - 経度
 * @param {string} y - 緯度
 * @param {[number, number, string][]} layer - 地層
 * @returns {any}
 */
const place = (name, x, y, layer) => ({
  name: element(name),
  data: { x: element(x), y: element(y) },
  edit: null,
  layer
});

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  vi.clearAllMocks();
  selects.clear();
  for (const id of ["first", "second", "third"]) {
    selects.set(`#${id}PlaceSelect`, "-");
  }
  rowCount = 0;
  modalHidden = true;
  vi.stubGlobal("document", {
    getElementById: () => ({
      childElementCount: rowCount,
      classList: { contains: () => modalHidden }
    })
  });
  state.allSetIs = false;
  state.rotateTime = 0;
  state.dataInputArr = {
    地点1: place("A", "130", "30", [[0, 100, "砂岩層"]]),
    地点2: place("B", "140", "35", [[100, 300, "泥岩層"]]),
    地点3: place("", "135", "40", [[50, 100, "不明な層"]])
  };
});

/** 1フレーム描画する */
function draw() {
  const p = recorderP5({ PI: Math.PI });
  p.select = (/** @type {string} */ id) => element(selects.get(id) ?? "");
  drawSimulation(p);
  return p;
}

/** 描いた文字列 */
const texts = () => vi.mocked(drawWebglText).mock.calls.map((c) => c[1]);

describe("柱状図", () => {
  it("経度の範囲を端から端まで使い、地点を配置する", () => {
    const p = draw();

    const columns = p
      .argsOf("translate")
      .filter(
        (/** @type {number[]} */ t) => t[1] === 0 && Math.abs(t[2]) <= 500
      );
    const [a, b] = columns.slice(-3);
    // 経度の幅10°は緯度の幅10°と同じ縮尺で、西端と東端に置く
    expect(a[0]).toBeCloseTo(-500);
    expect(b[0]).toBeCloseTo(500);
    // 北にある地点ほど奥（zが小さい）
    expect(b[2]).toBeLessThan(a[2]);
  });

  it("柱の高さは地層の厚さに比例する", () => {
    const heights = draw()
      .argsOf("box")
      .map((/** @type {number[]} */ b) => b[1]);

    expect(heights[1]).toBeCloseTo(heights[0] * 2);
    expect(heights[2]).toBeCloseTo(heights[0] / 2);
  });

  it("地点名が空欄の地点は、管理用の名前を表示する", () => {
    draw();

    expect(texts()).toEqual(expect.arrayContaining(["A", "B", "地点3"]));
  });

  it("地点がなくても軸と方角を描く", () => {
    state.dataInputArr = {};

    draw();

    expect(texts()).toEqual(
      expect.arrayContaining(["経度", "緯度", "深さ", "東", "西", "南", "北"])
    );
  });

  it("登録画面を開いている間は視点を操作できない", () => {
    expect(draw().argsOf("orbitControl")).toHaveLength(1);
    modalHidden = false;
    expect(draw().argsOf("orbitControl")).toHaveLength(0);
  });
});

describe("地点をつなぐ平面", () => {
  beforeEach(() => {
    state.dataInputArr["地点3"].name = element("C");
    selects.set("#firstPlaceSelect", "A");
    selects.set("#secondPlaceSelect", "B");
    selects.set("#thirdPlaceSelect", "C");
    rowCount = 2;
    selects.set("#select1-1", "砂岩層");
    selects.set("#select2-1", "0m-100m");
    selects.set("#select3-1", "100m-300m");
    selects.set("#select4-1", "50m-100m");
  });

  it("選んだ層の上面と下面を、3地点の深さで結ぶ", () => {
    const vertices = draw().argsOf("vertex");

    // 上面と下面の三角形、側面の四角形3枚（未選択の組は描かない）
    expect(vertices).toHaveLength(3 + 3 + 4 * 3);
    const [a, b, c] = vertices.slice(0, 3);
    expect([a[0], b[0]]).toEqual([-500, 500]);
    expect(b[1] - a[1]).toBeGreaterThan(c[1] - a[1]);
  });

  it("地点を選んでいなければ平面を描かない", () => {
    selects.set("#thirdPlaceSelect", "-");

    expect(draw().argsOf("vertex")).toEqual([]);
  });

  it("全体表示では、登録済みの4組の平面を追加で描く", () => {
    selects.set("#firstPlaceSelect", "-");
    state.allSetIs = true;

    // 層は 2 + 2 + 3 + 3 = 10 枚で、1枚につき18頂点
    expect(draw().argsOf("vertex")).toHaveLength(180);
  });
});
