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
  page = await openSimulation("train-acceleration");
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

it("加速度の値を設定パネルに表示する", () => {
  page.fill("#accelerationInput", "-3");
  expect(page.text("#accelerationValue")).toBe("-3.0");
});

it("負の加速度で再生すると、電車が止まる", () => {
  page.click("#playPauseButton");
  page.run(30);
  page.fill("#accelerationInput", "-5");
  page.run(600);
  const train = () => JSON.stringify(page.argsOf("image"));
  const before = train();
  page.run(10);
  expect(train()).toBe(before);
});

it("再生すると、グラフに速度を記録する", async () => {
  page.click("#playPauseButton");
  page.run(30);
  const chart = await page.chart("graphCanvas");
  page.run(30);
  expect(chart.data.datasets[0].data.length).toBeGreaterThan(1);
});
