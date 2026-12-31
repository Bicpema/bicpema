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
  page = await openSimulation("uniform-linear-motion");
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
    open: ".js-settings-modal-open",
    modal: "#simulationSettingModal"
  });
});

it.each([
  ["#yellowCarSpeedInput", "99", "20"],
  ["#yellowCarSpeedInput", "", "1"],
  ["#redCarSpeedInput", "10", "10"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it("読み込み直後は車が動き、一時停止で止まり、再開できる", () => {
  expect(page.text("#playPauseButton")).toBe("一時停止");
  const running = page.run(5);
  expect(page.run(5) === running).toBe(false);
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("再開");
  const paused = page.settle();
  expect(page.run(5) === paused).toBe(true);
  page.click("#playPauseButton");
  expect(page.run(5) === paused).toBe(false);
});

it("リセットで、車が初期位置に戻って走り直す", () => {
  page.click("#resetButton");
  const start = page.settle();
  page.run(20);
  page.click("#playPauseButton");
  page.click("#resetButton");
  expect(page.text("#playPauseButton")).toBe("一時停止");
  expect(page.settle() === start).toBe(true);
});

it("グラフの切り替えで、x-tグラフとv-tグラフが入れ替わる", async () => {
  page.run(5);
  const chart = await page.chart("graphCanvas");
  const title = () => chart.options.plugins.title.text;
  expect(title()).toBe("x-tグラフ");
  page.click("#graphButton");
  page.run(2);
  expect(title()).toBe("v-tグラフ");
  page.click("#graphButton");
  page.run(2);
  expect(title()).toBe("x-tグラフ");
});

it("スケールの表示を切り替えられる", () => {
  page.click("#playPauseButton");
  expectDrawingToChange(page, () => page.click("#scaleCheckBox"));
});
