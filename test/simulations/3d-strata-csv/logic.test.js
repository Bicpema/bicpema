import { describe, it, expect, vi, beforeEach, afterAll } from "vitest";
import { drawWebglText } from "@bicpema/lib/components/webgl-text.js";
import { drawSimulation } from "../../../vite/simulations/3d-strata-csv/ts/logic.js";
import { state } from "../../../vite/simulations/3d-strata-csv/ts/state.js";
import { recorderP5, element } from "../../helpers/p5-recorder.js";

// 他のテストファイルが読み込んだモジュールを引き継がず、このファイルのモックを適用する
vi.hoisted(() => vi.resetModules());
afterAll(() => vi.resetModules());

vi.mock("@bicpema/lib/components/webgl-text.js", () => ({
  drawWebglText: vi.fn()
}));

const s = /** @type {any} */ (state);
/** 入力欄と選択欄の値 */
const inputs = new Map();
let rowCount = 0;
let modalHidden = true;

/**
 * 地点データを作る。
 * @param {string} name - 地点名
 * @param {string} x - x座標
 * @param {string} y - y座標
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
  inputs.clear();
  for (const id of ["first", "second", "third"]) {
    inputs.set(`#${id}PlaceSelect`, "-");
  }
  rowCount = 0;
  modalHidden = true;
  vi.stubGlobal("document", {
    getElementById: () => ({
      childElementCount: rowCount,
      classList: { contains: () => modalHidden }
    })
  });
  s.setRadioButton = element("auto");
  s.unitSelect = element("meter");
  s.rotateTime = 0;
  s.dataInputArr = {
    地点1: place("A", "0", "0", [[10, 100, "砂岩層"]]),
    地点2: place("B", "200", "50", [[100, 300, "泥岩層"]]),
    地点3: place("", "100", "100", [[50, 100, "不明な層"]])
  };
});

/** 1フレーム描画する */
function draw() {
  const p = recorderP5();
  p.select = (/** @type {string} */ id) => element(inputs.get(id) ?? "");
  drawSimulation(p);
  return p;
}

/** 描いた文字列 */
const texts = () => vi.mocked(drawWebglText).mock.calls.map((c) => c[1]);

describe("表示範囲", () => {
  it("自動設定のメートル表示では、0から最大の座標までの正方形にする", () => {
    draw();

    expect([s.xMin, s.xMax, s.yMin, s.yMax]).toEqual([0, 200, 0, 200]);
    expect([s.zMin, s.zMax]).toEqual([10, 300]);
    expect(texts()).toEqual(
      expect.arrayContaining(["x方向 (m)", "y方向 (m)", "地点3"])
    );
  });

  it("緯度経度の表示では、軸の名前を切り替える", () => {
    s.unitSelect.value("latlng");

    draw();

    expect(texts()).toEqual(expect.arrayContaining(["経度", "緯度"]));
    expect(s.xMax - s.xMin).toBeCloseTo(s.yMax - s.yMin);
  });

  it("手動設定では有効な入力値を使い、無効な値では直前の範囲を保つ", () => {
    s.setRadioButton.value("manual");
    inputs.set("#widthDirectionInput", "400");
    inputs.set("#depthDirectionMaxInput", "500");
    inputs.set("#depthDirectionMinInput", "0");
    draw();
    expect([s.xMax, s.yMax, s.zMin, s.zMax]).toEqual([400, 400, 0, 500]);

    inputs.set("#widthDirectionInput", "");
    inputs.set("#depthDirectionMinInput", "900");
    draw();

    expect([s.xMax, s.yMax, s.zMin, s.zMax]).toEqual([400, 400, 0, 500]);
  });

  it("モーダルを開いている間は視点を操作できない", () => {
    expect(draw().argsOf("orbitControl")).toHaveLength(1);
    modalHidden = false;
    expect(draw().argsOf("orbitControl")).toHaveLength(0);
  });
});

describe("柱状図と平面", () => {
  it("柱の高さは地層の厚さに比例する", () => {
    const heights = draw()
      .argsOf("box")
      .map((/** @type {number[]} */ b) => b[1]);

    expect(heights[1]).toBeCloseTo((heights[0] * 200) / 90);
  });

  it("選んだ3地点の層を面で結ぶ", () => {
    s.dataInputArr["地点3"].name = element("C");
    inputs.set("#firstPlaceSelect", "A");
    inputs.set("#secondPlaceSelect", "B");
    inputs.set("#thirdPlaceSelect", "C");
    rowCount = 2;
    inputs.set("#select1-1", "砂岩層");
    inputs.set("#select2-1", "10m-100m");
    inputs.set("#select3-1", "100m-300m");
    inputs.set("#select4-1", "50m-100m");

    const vertices = draw().argsOf("vertex");

    expect(vertices).toHaveLength(3 + 3 + 4 * 3);
    expect([vertices[0][0], vertices[1][0], vertices[2][0]]).toEqual([
      -500, 500, 0
    ]);
  });
});
