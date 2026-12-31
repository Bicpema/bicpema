import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectPlayback,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("tate-yoko-wave");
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
  expectPlayback(page, {
    labels: ["開始", "一時停止", "開始", "開始"]
  });
});

it("停止中に画面サイズを変えて戻しても、同じ波形になる", () => {
  page.click("#playPauseButton");
  page.run(10);
  page.click("#playPauseButton");
  const stopped = page.settle();
  page.resize(800, 600);
  expect(page.settle() === stopped).toBe(false);
  page.resize(1280, 720);
  expect(page.settle() === stopped).toBe(true);
});

it("速度スライダーの値を、フレームレートに反映する", () => {
  /** @type {number[]} */
  const rates = [];
  page.p.frameRate = (/** @type {number} */ rate) => rates.push(rate);
  page.click("#playPauseButton");
  for (const speed of ["10", "60"]) {
    page.fill("#speedSlider", speed);
    page.run(2);
  }
  expect(rates).toContain(10);
  expect(rates.at(-1)).toBe(60);
  expect(page.text("#playPauseButton")).toBe("一時停止");
});
