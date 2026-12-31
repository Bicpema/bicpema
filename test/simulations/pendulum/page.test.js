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
  page = await openSimulation("pendulum");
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
  ["#leftAngleInput", "180", "90"],
  ["#rightAngleInput", "", "0"],
  ["#leftLengthInput", "0", "1"],
  ["#rightLengthInput", "100", "20"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([
  ["左の角度", "#leftAngleInput", "40"],
  ["左の長さ", "#leftLengthInput", "5"],
  ["右の角度", "#rightAngleInput", "40"],
  ["右の長さ", "#rightLengthInput", "5"]
])("%sを変えると描画が変わる", (_name, selector, value) => {
  expectDrawingToChange(page, () => page.fill(selector, value));
});

it("グリッド線の表示を切り替えられる", () => {
  const initial = page.settle();
  expectDrawingToChange(page, () => page.click("#gridButton"));
  page.click("#gridButton");
  expect(page.settle() === initial).toBe(true);
});

it("再生中に設定を変えると、一時停止する", () => {
  page.click("#startButton");
  page.run(5);
  page.type("#leftAngleInput", "40");
  const changed = page.settle();
  expect(page.run(5) === changed).toBe(true);
});
