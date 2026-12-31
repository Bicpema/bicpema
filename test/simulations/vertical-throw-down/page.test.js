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
  page = await openSimulation("vertical-throw-down");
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
  ["#heightInput", "0", "10"],
  ["#heightInput", "25", "25"],
  ["#initialVelocityInput", "999", "30"],
  ["#initialVelocityInput", "0", "1"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([
  ["高さ", "#heightInput", "80"],
  ["初速度", "#initialVelocityInput", "30"]
])("%sを変えると描画が変わる", (_name, selector, value) => {
  expectDrawingToChange(page, () => page.fill(selector, value));
});

it("再生するとグラフに記録し、リセットで消える", async () => {
  page.click("#playPauseButton");
  page.run(5);
  const charts = await Promise.all([
    page.chart("vtCanvas"),
    page.chart("ytCanvas")
  ]);
  const counts = () =>
    charts.map((chart) => chart.data.datasets[0].data.length);
  page.run(10);
  const [vt, yt] = counts();
  expect(vt).toBeGreaterThan(1);
  expect(yt).toBeGreaterThan(1);
  page.click("#resetButton");
  page.settle();
  expect(Math.max(...counts())).toBeLessThanOrEqual(1);
});
