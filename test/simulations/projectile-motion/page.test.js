import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("projectile-motion");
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

it("開始で動き、一時停止で止まり、リセットで戻る", () => {
  expectPlayback(page, { start: "#startButton", stop: "#stopButton" });
});

it.each([
  ["#speedInput1", "", "0"],
  ["#angleInput1", "120", "90"],
  ["#weightInput2", "0", "0.1"],
  ["#dragInput2", "-1", "0"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([
  ["赤玉の高さ", "#heightInput1", "200"],
  ["青玉の高さ", "#heightInput2", "200"]
])("%sを変えると描画が変わる", (_name, selector, value) => {
  expectDrawingToChange(page, () => page.fill(selector, value));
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

it("開始と一時停止でボタンが入れ替わる", () => {
  expect(page.isVisible("#startButton")).toBe(true);
  expect(page.isVisible("#stopButton")).toBe(false);
  page.click("#startButton");
  expect(page.isVisible("#startButton")).toBe(false);
  expect(page.isVisible("#stopButton")).toBe(true);
});

it.each([
  ["#speedInput1", "60"],
  ["#angleInput1", "80"],
  ["#weightInput1", "50"],
  ["#dragInput1", "5"]
])("%sを変えて再生すると、軌跡が変わる", (selector, value) => {
  const run = () => {
    page.click("#startButton");
    page.run(30);
    page.click("#stopButton");
    return page.drawing();
  };
  page.fill("#dragInput1", "1");
  const before = run();
  page.click("#resetButton");
  page.fill(selector, value);
  expect(run() === before).toBe(false);
});

it("空欄の入力があっても再生できる", () => {
  for (const id of ["#speedInput1", "#weightInput1", "#dragInput1"]) {
    page.type(id, "");
  }
  expectDrawingToChange(page, () => {
    page.click("#startButton");
    page.run(10);
  });
});
