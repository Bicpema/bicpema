import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("air-column");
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

it("設定パネルを開閉できる", () => {
  expectModalToggles(page, { open: "#toggleModal", modal: "#settingsModal" });
});

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, {
    labels: ["開始", "一時停止", "再開", "開始"]
  });
});

/**
 * ボタンを続けて押す。
 * @param {string} selector - セレクター
 * @param {number} count - 回数
 */
function clickTimes(selector, count) {
  for (let i = 0; i < count; i++) page.click(selector);
}

it("閉管の倍振動数は、1から9までの奇数で変化する", () => {
  expectDrawingToChange(page, () => page.click("#mnPlusBtn"));
  expect(page.text("#mnDisplay")).toBe("3");
  clickTimes("#mnPlusBtn", 4);
  expect(page.text("#mnDisplay")).toBe("9");
  clickTimes("#mnMinusBtn", 5);
  expect(page.text("#mnDisplay")).toBe("1");
});

it("開管では倍振動数が1ずつ変化し、閉管に戻すと奇数になる", () => {
  expectDrawingToChange(page, () => page.fill("#typeSelect", "open"));
  page.click("#mnPlusBtn");
  expect(page.text("#mnDisplay")).toBe("2");
  page.fill("#typeSelect", "closed");
  expect(page.text("#mnDisplay")).toBe("1");
});

it("管の長さは、200から600の範囲で変化する", () => {
  expectDrawingToChange(page, () => page.click("#lplusBtn"));
  expect(page.text("#lDisplay")).toBe("450");
  clickTimes("#lplusBtn", 4);
  expect(page.text("#lDisplay")).toBe("600");
  clickTimes("#lminusBtn", 9);
  expect(page.text("#lDisplay")).toBe("200");
});

it("リセットで、管の種類・倍振動数・長さが初期値に戻る", () => {
  const initial = page.settle();
  page.fill("#typeSelect", "open");
  page.click("#mnPlusBtn");
  page.click("#lplusBtn");
  page.click("#resetButton");
  expect(page.get("#typeSelect").value).toBe("closed");
  expect(page.text("#mnDisplay")).toBe("1");
  expect(page.settle() === initial).toBe(true);
});
