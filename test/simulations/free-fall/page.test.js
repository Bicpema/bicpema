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
  page = await openSimulation("free-fall");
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
  ["#heightInput", "999", "100"],
  ["#heightInput", "1", "10"],
  ["#heightInput", "25", "25"],
  ["#dragCoefficientInput", "5", "2"],
  ["#dragCoefficientInput", "-1", "0"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([["高さ", "#heightInput", "100"]])(
  "%sを変えると描画が変わる",
  (_name, selector, value) => {
    expectDrawingToChange(page, () => page.fill(selector, value));
  }
);

it("開始前・一時停止中・リセット後は描画ループが止まる", () => {
  expect(page.looping).toBe(false);
  page.click("#playPauseButton");
  expect(page.looping).toBe(true);
  page.click("#playPauseButton");
  expect(page.looping).toBe(false);
  page.click("#playPauseButton");
  page.click("#resetButton");
  expect(page.looping).toBe(false);
});

it("グラフの表示を切り替えられる", async () => {
  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(true);
  expect(page.text("#graphToggleButton")).toBe("グラフを非表示");
  const chart = await page.chart("graphCanvas");
  page.click("#playPauseButton");
  page.run(10);
  expect(chart.data.datasets[0].data.length).toBeGreaterThan(0);

  page.click("#graphToggleButton");
  expect(page.isVisible("#graph")).toBe(false);
});

it("地面に着くと描画ループが止まる", () => {
  page.click("#playPauseButton");
  page.run(1000);
  expect(page.looping).toBe(false);
});

it("canvasの説明を、状態に合わせて更新する", () => {
  expect(page.description).toContain("ボールは静止しています。");
  page.click("#playPauseButton");
  page.run(2);
  expect(page.description).toContain("ボールは落下中です。");
  page.click("#playPauseButton");
  page.settle();
  expect(page.description).toContain("落下を一時停止しています。");
});
