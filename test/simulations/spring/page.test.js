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
  page = await openSimulation("spring");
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

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, { start: "#startButton", stop: "#stopButton" });
});

it.each([
  ["#konstantButton1", "", "0.1"],
  ["#weightButton1", "-2", "0.1"],
  ["#amplitudeButton2", "999", "200"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

/** リセットしてから一定のフレーム数だけ再生し、停止したときの描画を返す。 */
function runFromReset() {
  page.click("#resetButton");
  page.click("#startButton");
  page.run(20);
  page.click("#stopButton");
  return page.settle();
}

it.each([
  ["#konstantButton1", "10"],
  ["#combiButton1", "2"],
  ["#combiButton2", "3"],
  ["#weightButton1", "3"],
  ["#amplitudeButton1", "50"],
  ["#konstantButton2", "10"]
])("%sを変えてリセットすると、振動が変わる", (selector, value) => {
  const before = runFromReset();
  expect(runFromReset() === before).toBe(true);
  page.fill(selector, value);
  expect(runFromReset() === before).toBe(false);
});

it("再生すると、上下のグラフに変位を記録する", async () => {
  page.click("#startButton");
  page.run(5);
  const charts = await Promise.all([
    page.chart("chart1"),
    page.chart("chart2")
  ]);
  page.run(5);
  for (const chart of charts) {
    expect(chart.data.datasets[0].data.length).toBeGreaterThan(0);
  }
});

it("canvasの説明を、状態に合わせて更新する", () => {
  expect(page.description).toContain("停止しています。");
  page.click("#startButton");
  page.run(2);
  expect(page.description).toContain("おもりは振動中です。");
});

it("ばねの組み合わせは、定義された値だけを選べる", () => {
  const options = page.document.querySelectorAll("#combiButton1 option");
  expect(options.map((option) => option.textContent.trim())).toEqual([
    "1: 単独",
    "2: 並列",
    "3: 直列"
  ]);
});
