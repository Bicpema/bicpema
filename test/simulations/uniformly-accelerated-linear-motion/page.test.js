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
  page = await openSimulation("uniformly-accelerated-linear-motion");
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
  ["#initialVelocityInput", "10"],
  ["#accelerationInput", "8"]
])("%sを変えてリセットすると、描画に反映される", (selector, value) => {
  expectDrawingToChange(page, () => {
    page.fill(selector, value);
    page.click("#resetButton");
  });
});

it("範囲外や空欄の入力は、リセットで範囲内へ補正する", () => {
  page.type("#initialVelocityInput", "");
  page.type("#accelerationInput", "99");
  page.click("#resetButton");
  expect(page.get("#initialVelocityInput").value).toBe("0");
  expect(page.get("#accelerationInput").value).toBe("10");
});

it("等時間マーカーの表示を切り替えられる", () => {
  page.click("#playPauseButton");
  page.run(60);
  page.click("#playPauseButton");
  expectDrawingToChange(page, () => page.click("#showMarkersCheckBox"));
});

it("再生すると、グラフにデータを記録する", async () => {
  page.click("#playPauseButton");
  page.run(30);
  const chart = await page.chart("graphCanvas");
  page.run(30);
  expect(chart.data.datasets[0].data.length).toBeGreaterThan(1);
});
