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
  page = await openSimulation("doppler");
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
    modal: "#settingsModal"
  });
});

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, { start: "#startButton", stop: "#stopButton" });
});

it.each([
  ["#speedInput", "", "0"],
  ["#speedInput", "1200", "1000"],
  ["#speedInput", "-5", "0"],
  ["#speedInput", "500", "500"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it("開始前・一時停止中・リセット後は描画ループが止まる", () => {
  expect(page.looping).toBe(false);
  page.click("#startButton");
  expect(page.looping).toBe(true);
  page.click("#stopButton");
  expect(page.looping).toBe(false);
  page.click("#startButton");
  page.click("#resetButton");
  expect(page.looping).toBe(false);
});

it("音速を超えても再生できる", () => {
  page.fill("#speedInput", "500");
  expectPlayback(page, { start: "#startButton", stop: "#stopButton" });
});
