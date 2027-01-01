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
  page = await openSimulation("vertical-throw-up");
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
  ["#velocityInput", "999", "50"],
  ["#velocityInput", "0", "5"],
  ["#velocityInput", "12", "12"]
])("%sの入力「%s」は、確定すると%sになる", (selector, value, expected) => {
  expect(page.fill(selector, value)).toBe(expected);
});

it.each([["初速度", "#velocityInput", "10"]])(
  "%sを変えると描画が変わる",
  (_name, selector, value) => {
    expectDrawingToChange(page, () => page.fill(selector, value));
  }
);

it("最高点を過ぎて地面に戻ると、動きが止まる", () => {
  page.click("#playPauseButton");
  const landed = page.run(2000);
  expect(page.run(10) === landed).toBe(true);
});
