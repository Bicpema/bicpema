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
  page = await openSimulation("wave-reflection");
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

it("開始前・一時停止中・リセット後は描画ループが止まる", () => {
  expect(page.looping).toBe(false);
  page.click("#playPauseButton");
  expect(page.looping).toBe(true);
  page.click("#playPauseButton");
  expect(page.looping).toBe(false);
  page.click("#playPauseButton");
  page.click("#resetButton");
  expect(page.looping).toBe(false);
});

it("自由端と固定端を切り替えられ、再生中でも再生が続く", () => {
  const initial = page.settle();
  expect(page.text("#modeBtn")).toBe("自由端");
  page.click("#modeBtn");
  expect(page.text("#modeBtn")).toBe("固定端");
  expect(page.settle() === initial).toBe(false);
  page.click("#modeBtn");
  expect(page.settle() === initial).toBe(true);

  page.click("#playPauseButton");
  page.click("#modeBtn");
  const before = page.run(5);
  expect(page.run(5) === before).toBe(false);
  expect(page.text("#playPauseButton")).toBe("一時停止");
});
