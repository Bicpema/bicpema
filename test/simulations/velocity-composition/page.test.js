import { afterEach, beforeEach, expect, it } from "vitest";
import {
  closeSimulation,
  expectModalToggles,
  expectResizable,
  openSimulation
} from "../../helpers/simulation.js";

/** @type {import("../../helpers/simulation.js").SimulationPage} */
let page;

beforeEach(async () => {
  page = await openSimulation("velocity-composition");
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

/** 船と、川の流れのない背景だけの描画にする */
function stopRiver() {
  page.fill("#riverSpeedInput", "0");
  page.click("#resetButton");
}

it("再生中は船が動き、一時停止で止まり、リセットで戻る", () => {
  stopRiver();
  const initial = page.settle();
  expect(page.run(5) === initial).toBe(true);
  expect(page.text("#playPauseButton")).toBe("開始");
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("一時停止");
  expect(page.run(10) === initial).toBe(false);
  page.click("#playPauseButton");
  expect(page.text("#playPauseButton")).toBe("再開");
  const paused = page.settle();
  expect(page.run(10) === paused).toBe(true);
  page.click("#resetButton");
  expect(page.text("#playPauseButton")).toBe("開始");
  expect(page.settle() === initial).toBe(true);
});

it.each([
  ["#riverSpeedInput", "7.5", "#riverSpeedValue", "7.5"],
  ["#boatSpeedInput", "-4", "#boatSpeedValue", "4.0 m/s → 上流"],
  ["#boatSpeedInput", "0", "#boatSpeedValue", "0.0 m/s（停止）"],
  ["#boatSpeedInput", "2.5", "#boatSpeedValue", "2.5 m/s ← 下流"]
])("%sを%sにすると、%sに%sと表示する", (input, value, label, text) => {
  page.fill(input, value);
  page.settle();
  expect(page.text(label)).toBe(text);
});
