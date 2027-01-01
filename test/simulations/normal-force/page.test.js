import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectDrawingToChange,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("normal-force");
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

/** 坂の角度・質量・重力加速度の入力欄 */
const INPUTS = ["#angle", "#mass", "#gravity"];

beforeEach(() => {
  page.document
    .querySelectorAll('input[type="number"]')
    .forEach((input, index) => {
      input.id = INPUTS[index].slice(1);
    });
  page.document.querySelectorAll("button").forEach((button) => {
    if (/^[123]$/.test(button.textContent)) {
      button.id = `pattern${button.textContent}`;
    }
  });
});

it("開始と一時停止でボタンが入れ替わり、リセットで戻る", () => {
  const before = page.settle();
  expect(page.isVisible("#stopButton")).toBe(false);
  page.click("#startButton");
  expect(page.isVisible("#startButton")).toBe(false);
  expect(page.isVisible("#stopButton")).toBe(true);
  expect(page.run(10) === before).toBe(false);

  page.click("#stopButton");
  expect(page.isVisible("#startButton")).toBe(true);
  const stopped = page.settle();
  expect(page.run(10) === stopped).toBe(true);
  page.click("#resetButton");
  expect(page.settle() === before).toBe(true);
});

it("表示パターンを切り替えると描画が変わる", () => {
  const first = page.settle();
  page.click("#pattern2");
  const second = page.settle();
  page.click("#pattern3");
  expect(new Set([first, second, page.settle()]).size).toBe(3);
  page.click("#pattern1");
  expect(page.settle() === first).toBe(true);
});

it.each(["#pattern1", "#pattern2", "#pattern3"])(
  "%sで、角度・質量・重力加速度を変えると描画が変わる",
  (pattern) => {
    page.click(pattern);
    expectDrawingToChange(page, () => page.fill("#angle", "40"));
    expectDrawingToChange(page, () => page.fill("#mass", "5"));
    expectDrawingToChange(page, () => page.fill("#gravity", "5"));
    page.click("#startButton");
    page.run(100);
  }
);

it.each([
  ["#angle", "120", "89.9"],
  ["#mass", "-5", "0"],
  ["#gravity", "", "0"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it("入力欄が空欄や範囲外でも再生できる", () => {
  page.type("#angle", "");
  page.type("#mass", "-1");
  page.type("#gravity", "");
  page.click("#startButton");
  page.run(10);
  expect(page.isVisible("#stopButton")).toBe(true);
});
