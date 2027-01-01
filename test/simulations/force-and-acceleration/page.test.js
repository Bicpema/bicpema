import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("force-and-acceleration");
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

it.each([
  ["#massInput", "2.5", "2.5"],
  ["#massInput", "99", "5"],
  ["#massInput", "", "0.5"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([["質量", "#massInput", "3"]])(
  "%sを変えると描画が変わる",
  (_name, selector, value) => {
    expectDrawingToChange(page, () => page.fill(selector, value));
  }
);

it("台車をドラッグすると動き、リセットと最大値の消去で戻る", () => {
  const before = page.settle();
  page.drag([250, 450], [450, 450]);
  page.click("#resetButton");
  // リセットしても最大値の表示は残る
  expect(page.settle() === before).toBe(false);
  page.click("#clearMaxButton");
  expect(page.settle() === before).toBe(true);
});
