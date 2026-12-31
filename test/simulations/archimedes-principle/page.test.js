import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("archimedes-principle");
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
  expectModalToggles(page, {
    open: "#settingsButton",
    modal: "#simulationSettingModal"
  });
});

it.each([
  ["0.5", "0.50", "水中体積比: 50%"],
  ["2", "2.00", "水中体積比: 100%"],
  ["1", "1.00", "水中体積比: 100%"]
])("円柱の密度を%sにすると、水中体積比が変わる", (density, label, ratio) => {
  page.fill("#densitySlider", density);
  page.run(1000);
  expect(page.text("#densityValue")).toBe(label);
  expect(page.text("#submergedRatioLabel")).toBe(ratio);
});

it("円柱をドラッグして沈め、リセットで戻せる", () => {
  const before = page.run(1000);
  page.pressMouse(page.p.width * 0.5, page.p.width * 0.225);
  page.run(1);
  page.moveMouse(page.p.width * 0.5, page.p.width * 0.345);
  expect(page.run(5) === before).toBe(false);
  page.releaseMouse();

  page.click("#resetButton");
  expect(page.run(1000) === before).toBe(true);
});

it("リセットしても密度は保たれる", () => {
  page.fill("#densitySlider", "0.5");
  page.click("#resetButton");
  expect(page.get("#densitySlider").value).toBe("0.5");
});
