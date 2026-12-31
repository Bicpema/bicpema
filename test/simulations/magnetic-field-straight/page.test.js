import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("magnetic-field-straight");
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

it.each([
  ["-4", "電流の強さ: -4.0 A", "時計回り", "0.0800"],
  ["0", "電流の強さ: 0.0 A", "なし（I=0）", "0.0000"],
  ["1", "電流の強さ: 1.0 A", "反時計回り", "0.0200"]
])("電流%sAの向きと大きさを表示する", (value, label, direction, strength) => {
  page.fill("#currentSlider", value);
  page.settle();
  expect(page.text("#currentLabel")).toBe(label);
  expect(page.text("#fieldDirectionValue")).toBe(direction);
  expect(page.text("#bValueDisplay")).toBe(strength);
});

it("電流の最小値と最大値で、描画が変わる", () => {
  const initial = page.settle();
  page.fill("#currentSlider", "-4");
  const min = page.settle();
  page.fill("#currentSlider", "4");
  expect(new Set([initial, min, page.settle()]).size).toBe(3);
});

it("リセットで、電流が初期値に戻る", () => {
  page.fill("#currentSlider", "3");
  page.click("#resetButton");
  expect(page.get("#currentSlider").value).toBe("1");
  expect(page.text("#bValueDisplay")).toBe("0.0200");
});
