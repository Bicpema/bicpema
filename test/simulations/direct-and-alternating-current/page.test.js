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
  page = await openSimulation("direct-and-alternating-current");
  page.settle();
});

afterEach(closeSimulation);

/** 直流・交流の順に並ぶ、画面の電流の値 (A) */
function currents() {
  return page
    .texts()
    .filter((text) => /^-?\d\.\d\d$/.test(text))
    .map(Number);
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

it.each([
  ["#dcVoltageInput", "8", "#dcVoltageDisplay", "8.0 V"],
  ["#acVoltageInput", "8", "#acVoltageDisplay", "8.0 V"],
  ["#resistanceInput", "20", "#resistanceDisplay", "20 Ω"]
])("停止中に%sを変えると描画が変わる", (input, value, display, expected) => {
  expectDrawingToChange(page, () => page.fill(input, value));
  expect(page.text(display)).toBe(expected);
});

it("交流だけ、電流の向きが半周期ごとに変わる", () => {
  expect(currents()).toEqual([0.5, 0]);
  page.click("#playPauseButton");
  // 0.5 Hzの交流は、0.5秒で正の最大、1.5秒で負の最大になる
  page.run(30);
  expect(currents()).toEqual([0.5, 0.5]);
  page.run(60);
  expect(currents()).toEqual([0.5, -0.5]);
});

it("周波数を2倍にすると、2倍の速さで向きが変わる", () => {
  page.fill("#frequencyInput", "1");
  page.click("#playPauseButton");
  page.run(45);
  expect(currents()).toEqual([0.5, -0.5]);
});

it("LEDは、交流の逆向きの間は電流が流れない", () => {
  page.click("#loadLed");
  page.click("#playPauseButton");
  page.run(30);
  expect(currents()).toEqual([0.3, 0.3]);
  page.run(60);
  expect(currents()).toEqual([0.3, 0]);
});

it("電子を非表示にできる", () => {
  expect(page.texts().some((text) => text.startsWith("電子"))).toBe(true);
  expectDrawingToChange(page, () => page.click("#electronInput"));
  expect(page.texts().some((text) => text.startsWith("電子"))).toBe(false);
});

it("グラフに波形と実効値を描き、10秒ごとにページを進める", async () => {
  const chart = await page.chart("acGraph");
  const [voltage, , effective] = chart.data.datasets;
  page.fill("#acVoltageInput", "10");
  expect(effective.data[0].y).toBeCloseTo(7.071, 3);

  page.click("#playPauseButton");
  page.run(300);
  const voltages = voltage.data.map(
    (/** @type {{ y: number }} */ point) => point.y
  );
  expect(Math.max(...voltages)).toBeCloseTo(10, 1);
  expect(voltage.data.at(-1).x).toBeGreaterThan(4.9);

  page.run(330);
  expect(voltage.data.at(-1).x).toBeLessThan(1);
  expect(chart.options.scales.x.ticks.callback(2)).toBe("12");

  page.click("#resetButton");
  expect(voltage.data).toEqual([{ x: 0, y: 0 }]);
  expect(chart.options.scales.x.ticks.callback(2)).toBe("2");
});

it("開始前に電圧を変えると、グラフの始点も変わる", async () => {
  const chart = await page.chart("dcGraph");
  page.fill("#dcVoltageInput", "8");
  expect(chart.data.datasets[0].data).toEqual([{ x: 0, y: 8 }]);
});
