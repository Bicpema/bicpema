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
  page = await openSimulation("water-flow-model");
  page.settle();
});

afterEach(closeSimulation);

/**
 * 回路の種類を選ぶ。
 * @param {string} selector - ラジオボタンのセレクター
 */
function selectCircuit(selector) {
  page.click(selector);
  page.settle();
}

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
  expectPlayback(page, { labels: ["開始", "一時停止", "再開", "開始"] });
});

it("停止中は描画ループが止まる", () => {
  expect(page.looping).toBe(false);
  page.click("#playPauseButton");
  expect(page.looping).toBe(true);
  page.click("#playPauseButton");
  expect(page.looping).toBe(false);
});

it.each([
  ["#voltageInput", "12", "#voltageDisplay"],
  ["#resistance1Input", "50", "#resistance1Display"]
])("%sを変えると、表示と描画が変わる", (selector, value, display) => {
  expectDrawingToChange(page, () => page.type(selector, value));
  expect(page.text(display)).toBe(value);
});

it.each([
  ["#voltageInput", "999", "12"],
  ["#voltageInput", "-1", "0"],
  ["#resistance1Input", "0", "10"],
  ["#resistance1Input", "999", "50"]
])("%sの入力「%s」は%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it("抵抗R2の設定は、抵抗が2つの回路でだけ表示する", () => {
  page.click("#toggleModal");
  expect(page.isVisible("#resistance2Row")).toBe(false);
  selectCircuit("#circuitSeries");
  expect(page.isVisible("#resistance2Row")).toBe(true);
  expectDrawingToChange(page, () => page.type("#resistance2Input", "50"));
  selectCircuit("#circuitSingle");
  expect(page.isVisible("#resistance2Row")).toBe(false);
});

it.each([
  [
    "#circuitSingle",
    ["V1 = 6.0 V", "R1 = 20 Ω", "0.30 A", "合成抵抗 20.0 Ω"],
    "I = 0.30 A"
  ],
  [
    "#circuitSeries",
    ["V1 = 2.4 V", "V2 = 3.6 V", "R2 = 30 Ω", "0.12 A", "合成抵抗 50.0 Ω"],
    "I = 0.12 A"
  ],
  [
    "#circuitParallel",
    ["V1 = 6.0 V", "V2 = 6.0 V", "0.30 A", "0.20 A", "合成抵抗 12.0 Ω"],
    "I = 0.50 A"
  ]
])("%sの電流・電圧・抵抗を表示する", (selector, labels, total) => {
  selectCircuit(selector);
  expect(page.texts()).toEqual(expect.arrayContaining(labels));
  expect(page.texts().some((text) => text.endsWith(total))).toBe(true);
});

it("電圧が0Vなら、開始しても水は流れない", () => {
  page.type("#voltageInput", "0");
  page.click("#playPauseButton");
  const before = page.run(2);
  expect(page.run(10)).toBe(before);
});

it("文字と回路図は、水が流れている間は描き直さない", () => {
  expect(page.texts().length).toBeGreaterThan(0);
  page.click("#playPauseButton");
  page.run(2);
  expect(page.texts()).toEqual([]);
  page.type("#voltageInput", "12");
  page.run(1);
  expect(page.texts()).toContain("V = 12 V");
});

it("水流モデルをドラッグすると向きが変わり、リセットで戻る", () => {
  const initial = page.settle();
  page.drag([300, 200], [400, 250]);
  expect(page.drawing() === initial).toBe(false);
  page.click("#resetButton");
  expect(page.settle()).toBe(initial);
});

it("水流モデルの外をドラッグしても、向きは変わらない", () => {
  const initial = page.settle();
  page.drag([800, 200], [700, 250]);
  expect(page.settle()).toBe(initial);
});

it("I-Vグラフが、回路全体の電圧と電流を示す", async () => {
  const chart = await page.chart("ivGraph");
  selectCircuit("#circuitParallel");
  const [point, line] = chart.data.datasets;
  expect(point.data).toEqual([{ x: 6, y: 0.5 }]);
  expect(line.data).toEqual([
    { x: 0, y: 0 },
    { x: 12, y: 1 }
  ]);
});

it("リセットすると、設定も初期値に戻る", () => {
  const initial = page.settle();
  page.click("#toggleModal");
  selectCircuit("#circuitParallel");
  page.type("#voltageInput", "12");
  page.type("#resistance1Input", "50");
  page.click("#resetButton");
  expect(page.settle()).toBe(initial);
  expect(page.get("#circuitSingle").checked).toBe(true);
  expect(page.get("#voltageInput").value).toBe("6");
  expect(page.get("#resistance1Input").value).toBe("20");
  expect(page.isVisible("#resistance2Row")).toBe(false);
});
