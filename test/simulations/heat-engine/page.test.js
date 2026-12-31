import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("heat-engine");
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

it("一時停止と再開で、サイクルの停止と再開が切り替わる", () => {
  expect(page.text("#playPauseButton")).toBe("一時停止");
  page.run(10);
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("再開");
  const paused = page.settle();
  expect(page.run(10) === paused).toBe(true);

  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("一時停止");
  expect(page.run(10) === paused).toBe(false);
});

it("一時停止中にリセットすると、初期状態から再生される", () => {
  page.click("#resetButton");
  const first = page.settle();
  page.run(50);
  page.click("#playPauseButton");
  page.click("#resetButton");
  expect(page.text("#playPauseButton")).toBe("一時停止");
  expect(page.settle() === first).toBe(true);
  expect(page.run(10) === first).toBe(false);
});
