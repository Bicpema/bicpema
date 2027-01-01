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
  page = await openSimulation("specific-heat-and-heat-capacity");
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
  ["物質Aの種類", "#materialSelectA", "2"],
  ["物質Aの質量", "#massSelectA", "0"],
  ["物質Bの種類", "#materialSelectB", "4"],
  ["物質Bの質量", "#massSelectB", "1"]
])("%sを変えると描画が変わる", (_name, selector, value) => {
  expectDrawingToChange(page, () => page.fill(selector, value));
});
