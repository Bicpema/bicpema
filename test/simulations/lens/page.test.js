import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("lens");
  page.settle();
});

afterEach(closeSimulation);

it("読み込みが終わると、読み込み表示を消して描画する", () => {
  expect(page.isVisible("#loadingSpinner")).toBe(false);
  expect(page.calls.length).toBeGreaterThan(0);
});

it("画面サイズを変えても描画できる", () => {
  expectResizable(page);
});

it.each([
  ["物体の位置", 0, 256],
  ["スクリーンの位置", 1, 256],
  ["焦点距離", 2, 410]
])("%sのスライダーを動かすと描画が変わる", (_name, index, value) => {
  const slider = page.document.querySelectorAll('input[type="range"]')[index];
  slider.id = "target";
  expectDrawingToChange(page, () => page.fill("#target", value));
});

/** レンズと物体の選択欄にidを付ける */
function nameSelects() {
  const [lens, object] = page.document.querySelectorAll("select");
  lens.id = "lens";
  object.id = "object";
}

it.each(["凹レンズ", "半分の凸レンズ", "縞々のスリットの凸レンズ"])(
  "%sを選ぶと描画が変わり、凸レンズに戻すと元に戻る",
  (lens) => {
    nameSelects();
    const before = page.settle();
    expectDrawingToChange(page, () => page.fill("#lens", lens));
    page.fill("#lens", "凸レンズ");
    expect(page.settle() === before).toBe(true);
  }
);

it.each(["LED", "ろうそく"])("物体を%sにすると描画が変わる", (object) => {
  nameSelects();
  expectDrawingToChange(page, () => page.fill("#object", object));
});

it.each(["凸レンズ", "凹レンズ", "半分の凸レンズ", "縞々のスリットの凸レンズ"])(
  "%sで、物体を焦点の内側から外側まで動かしても描画できる",
  (lens) => {
    nameSelects();
    const [position] = page.document.querySelectorAll('input[type="range"]');
    position.id = "position";
    page.fill("#lens", lens);
    const drawings = [0, 128, 256, 384, 500].map((value) => {
      page.fill("#position", value);
      return page.settle();
    });
    expect(new Set(drawings).size).toBe(5);
  }
);
